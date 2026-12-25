/** Sharing outside the team: expiring links with an open log, the partner portal, and each document's sharing history. */
import { isSuper } from "./downloads";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { canReadDocument, getViewer, logAudit } from "./access";
import { brandedEmail, sendEmail, siteUrl } from "./emails";
import { STAGE_BY_KEY, needsSignature, stagesFor } from "../lib/stages";
import { applyOrgFacts } from "../lib/org-facts";
import { currentFacts } from "./orgSync";
import { fillForPerson } from "../lib/person-fill";
import { signedPerson } from "./signerFacts";
import { buildIcs, toBase64 } from "../lib/ics";
import { roleLabel } from "../lib/taxonomy";

export const SHARERS = ["admin", "ceo", "ops", "partnerships", "lead"];
export function token() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function event(ctx: MutationCtx, documentId: Id<"documents">, kind: string, detail: string, by?: string) {
  await ctx.db.insert("shareEvents", { documentId, kind, detail, by, at: Date.now() });
}

export async function canShare(ctx: MutationCtx, documentId: Id<"documents">) {
  const viewer = await getViewer(ctx);
  if (!viewer || !SHARERS.includes(viewer.role)) throw new Error("Your role can't share documents outside the team.");
  const doc = await ctx.db.get(documentId);
  if (!doc || !canReadDocument(viewer, doc, viewer.policy)) throw new Error("Document not found.");
  if (doc.classification === "restricted" && !["admin", "ceo"].includes(viewer.role)) throw new Error("Only administrators can share restricted records.");
  return { viewer, doc };
}

export const createLink = mutation({
  args: { documentId: v.id("documents"), days: v.number(), label: v.optional(v.string()), recipientEmail: v.optional(v.string()), allowDownload: v.optional(v.boolean()) },
  handler: async (ctx, a) => {
    const { viewer, doc } = await canShare(ctx, a.documentId);
    const days = Math.min(Math.max(Math.round(a.days), 1), 90);
    const t = token();
    const now = Date.now();
    // Only the Super Administrator can let a link's recipient download the file.
    const allowDownload = a.allowDownload === true && isSuper(viewer) ? true : undefined;
    await ctx.db.insert("shareLinks", { documentId: a.documentId, token: t, label: a.label?.trim() || undefined, recipientEmail: a.recipientEmail?.trim().toLowerCase() || undefined, expiresAt: now + days * 86_400_000, revoked: false, createdBy: viewer.name, createdById: viewer.userId, createdAt: now, views: 0, allowDownload });
    await event(ctx, a.documentId, "link_created", `Link${a.label ? ` "${a.label.trim()}"` : ""}${a.recipientEmail ? ` for ${a.recipientEmail.trim()}` : ""}, expires in ${days} days`, viewer.name);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.link_created", targetType: "document", targetId: doc.ref, detail: `${days} days` });
    return { token: t };
  },
});

/** Super Administrator: let a link's recipient download the file, or stop them. */
export const setLinkDownload = mutation({
  args: { linkId: v.id("shareLinks"), allow: v.boolean() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!isSuper(viewer)) throw new Error("Only the Super Administrator can allow downloads.");
    const link = await ctx.db.get(a.linkId);
    if (!link) throw new Error("That link no longer exists.");
    await ctx.db.patch(link._id, { allowDownload: a.allow || undefined });
    await event(ctx, link.documentId, "link_created", `Downloads ${a.allow ? "allowed" : "turned off"} for ${link.recipientEmail ?? link.label ?? "a link"}`, viewer!.name);
    return { ok: true };
  },
});

export const revokeLink = mutation({
  args: { linkId: v.id("shareLinks") },
  handler: async (ctx, { linkId }) => {
    const link = await ctx.db.get(linkId);
    if (!link) throw new Error("Link not found.");
    const { viewer } = await canShare(ctx, link.documentId);
    await ctx.db.patch(linkId, { revoked: true });
    await event(ctx, link.documentId, "link_revoked", `Link${link.label ? ` "${link.label}"` : ""} revoked`, viewer.name);
    return { ok: true };
  },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ViewerT = NonNullable<Awaited<ReturnType<typeof getViewer>>>;

/** Team members a pack can be sent or forwarded to. */
export const teamRecipients = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return [];
    const users = await ctx.db.query("users").take(1000);
    return users
      .filter((u) => u.role && u.email && !u.accessRevoked && u.role !== "partner")
      .map((u) => ({
        id: u._id,
        name: u.name || u.email || "Member",
        email: (u.email ?? "").toLowerCase(),
        role: String(u.role),
        roleLabel: roleLabel(String(u.role)),
        department: u.department ?? "",
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
});

/** The day the pack sits on the reader's calendar: three days from now, or the day the links end if sooner. */
function reviewDay(days: number, now: number) {
  const offset = Math.max(1, Math.min(days, 3));
  return new Date(now + offset * 86_400_000).toISOString().slice(0, 10);
}

/** Create the links, fill the text for the reader, put the pack on their calendar, then email it. */
async function deliverPack(
  ctx: MutationCtx,
  viewer: ViewerT,
  a: {
    documentIds: Id<"documents">[];
    name: string;
    email: string;
    packName?: string;
    message?: string;
    days: number;
    addToCalendar: boolean;
    forwarded: boolean;
  },
) {
  const now = Date.now();
  const site = siteUrl();
  const items: { title: string; ref: string; token: string; note: string }[] = [];
  const emailDocs: { ref: string; title: string; url: string }[] = [];
  const facts = await currentFacts(ctx);
  // The details the person gave when they signed (their signed name, role and
  // date), or the name typed here when they have not signed yet.
  const signed = await signedPerson(ctx, a.email);
  const who = { name: signed.name || a.name, email: a.email, title: signed.title, ndaSignedAt: signed.ndaSignedAt, code: signed.code };
  const sender = viewer.name;
  for (const id of [...new Set(a.documentIds)]) {
    const doc = await ctx.db.get(id);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) throw new Error("Document not found.");
    if (doc.classification === "restricted" && !["admin", "ceo"].includes(viewer.role)) throw new Error("Only administrators can share restricted records.");
    const t = token();
    const label = `${a.packName ? `${a.packName} pack` : "Pack"} for ${a.name}`;
    const base = applyOrgFacts((doc.content ?? "").trim(), doc.ref, facts);
    const filledContent = base
      ? fillForPerson(base, { ...who, signedAt: signed.signedDates[doc.ref] ?? null }, { name: viewer.name, title: viewer.title || "" })
      : undefined;
    await ctx.db.insert("shareLinks", {
      documentId: id,
      token: t,
      label,
      recipientEmail: a.email,
      expiresAt: now + a.days * 86_400_000,
      revoked: false,
      createdBy: viewer.name,
      createdById: viewer.userId,
      createdAt: now,
      views: 0,
      ...(filledContent ? { filledContent, filledFor: a.email, filledAt: now } : {}),
    });
    await event(ctx, id, "email", `${a.forwarded ? "Forwarded to" : "Sent to"} ${a.name} (${a.email})${a.packName ? ` in the ${a.packName} pack` : " in a pack"}; link expires in ${a.days} days`, viewer.name);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: a.forwarded ? "document.pack_forwarded" : "document.pack_sent", targetType: "document", targetId: doc.ref, detail: `${a.email}, ${a.days} days` });
    const beforeNda = stagesFor(doc).some((s) => STAGE_BY_KEY[s]?.beforeNda);
    items.push({ title: doc.title, ref: doc.ref, token: t, note: needsSignature(doc) ? "To read now. We will send this separately for your signature." : beforeNda ? doc.description.slice(0, 140) : doc.description.slice(0, 140) });
    emailDocs.push({ ref: doc.ref, title: doc.title, url: `${site}/s/${t}` });
  }
  if (items.length === 0) throw new Error("Choose at least one document.");

  const day = reviewDay(a.days, now);
  const recipient = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", a.email)).first();
  const isTeam = Boolean(recipient && !recipient.accessRevoked && recipient.role && recipient.role !== "partner");
  let calendarAdded = false;
  if (a.addToCalendar && isTeam && recipient) {
    const total = items.length;
    await ctx.db.insert("calendarEntries", {
      title: `Read: ${a.packName ?? "Document pack"} from ${sender} (${total} ${total === 1 ? "document" : "documents"})`.slice(0, 180),
      notes: [
        `${total} ${total === 1 ? "document" : "documents"} shared with you by ${sender} of The Gathering & Co.`,
        ...items.map((i) => `- ${i.title} (${i.ref}): ${site}/s/${i.token}`),
        "",
        `The links expire in ${a.days} days.`,
      ].join("\n").slice(0, 2000),
      start: Date.parse(`${day}T09:00:00+03:00`),
      allDay: true,
      ownerId: viewer.userId,
      ownerEmail: viewer.email.toLowerCase(),
      ownerName: viewer.name,
      audience: "private",
      department: recipient.department || undefined,
      assigneeEmails: [a.email],
      kind: "Documents",
      createdAt: now,
    });
    await ctx.db.insert("notifications", {
      title: `${sender} shared ${items.length} ${items.length === 1 ? "document" : "documents"} with you`.slice(0, 120),
      body: `${a.packName ?? "Document pack"} added to your calendar for ${new Date(`${day}T09:00:00+03:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. The email has a private link to each document.`,
      kind: "documents",
      link: "/calendar",
      audienceUser: recipient._id,
      readBy: [],
      createdAt: now,
    });
    calendarAdded = true;
  }

  await ctx.scheduler.runAfter(0, internal.sharing.emailPack, {
    name: a.name,
    email: a.email,
    sender,
    senderId: viewer.userId,
    purpose: a.packName,
    message: a.message,
    days: a.days,
    items,
    forwarded: a.forwarded || undefined,
    calendar: a.addToCalendar ? { date: day, documents: emailDocs } : undefined,
  });
  return { sent: items.length, calendarAdded };
}

/** Send several documents to one person in a single email, each through its own expiring link. */
export const sendPack = mutation({
  args: {
    documentIds: v.array(v.id("documents")),
    recipientName: v.string(),
    recipientEmail: v.string(),
    purpose: v.optional(v.string()),
    /** A name for the pack when it is chosen by role, such as "Finance Lead". */
    packLabel: v.optional(v.string()),
    message: v.optional(v.string()),
    days: v.number(),
    /** Add the pack to the reader's calendar and attach a calendar invite. On by default. */
    addToCalendar: v.optional(v.boolean()),
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) throw new Error("Your role can't share documents outside the team.");
    const name = a.recipientName.trim();
    const email = a.recipientEmail.trim().toLowerCase();
    if (name.length < 2) throw new Error("Add the person's name.");
    if (!EMAIL_RE.test(email)) throw new Error("That email address doesn't look right.");
    if (a.documentIds.length === 0) throw new Error("Choose at least one document.");
    if (a.documentIds.length > 30) throw new Error("Send up to 30 documents at a time.");
    const days = Math.min(Math.max(Math.round(a.days), 1), 90);
    const stage = a.purpose ? STAGE_BY_KEY[a.purpose] : undefined;
    const packName = a.packLabel?.trim().slice(0, 80) || stage?.label;
    return deliverPack(ctx, viewer, {
      documentIds: a.documentIds,
      name,
      email,
      packName,
      message: a.message?.trim().slice(0, 1500) || undefined,
      days,
      addToCalendar: a.addToCalendar !== false,
      forwarded: false,
    });
  },
});

/** Forward a pack already sent from the Hub to another person, with fresh links for them. */
export const forwardEmail = mutation({
  args: {
    emailId: v.id("sentEmails"),
    recipientName: v.string(),
    recipientEmail: v.string(),
    message: v.optional(v.string()),
    days: v.optional(v.number()),
    addToCalendar: v.optional(v.boolean()),
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in to forward this pack.");
    if (!SHARERS.includes(viewer.role)) throw new Error("Your role can't forward document packs.");
    const row = await ctx.db.get(a.emailId);
    if (!row) throw new Error("Email not found.");
    if (row.kind !== "pack") throw new Error("Only document packs can be forwarded. Use the Library to send a new pack or signature request.");
    const name = a.recipientName.trim();
    const email = a.recipientEmail.trim().toLowerCase();
    if (name.length < 2) throw new Error("Add the person's name.");
    if (!EMAIL_RE.test(email)) throw new Error("That email address doesn't look right.");
    if (email === row.toEmail.toLowerCase()) throw new Error("This pack was already sent to that address.");
    const ids: Id<"documents">[] = [];
    for (const d of row.documents) {
      if (d.action !== "read") continue;
      const doc = await ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", d.ref)).first();
      if (!doc) throw new Error(`${d.ref} is no longer in the library.`);
      if (doc.classification === "restricted" && !["admin", "ceo"].includes(viewer.role)) throw new Error("Only administrators can forward restricted records.");
      if (!canReadDocument(viewer, doc, viewer.policy)) throw new Error(`Your role can't read ${d.ref}.`);
      ids.push(doc._id);
    }
    if (ids.length === 0) throw new Error("This email has no documents to forward.");
    const days = Math.min(Math.max(Math.round(a.days ?? 14), 1), 90);
    return deliverPack(ctx, viewer, {
      documentIds: ids,
      name,
      email,
      packName: row.packLabel ?? undefined,
      message: a.message?.trim().slice(0, 1500) || undefined,
      days,
      addToCalendar: a.addToCalendar !== false,
      forwarded: true,
    });
  },
});

/** What a pack will look like before it is sent: each document with the person's details filled in. */
export const previewPack = query({
  args: {
    documentIds: v.array(v.id("documents")),
    recipientName: v.string(),
    recipientEmail: v.string(),
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return null;
    const email = a.recipientEmail.trim().toLowerCase();
    const typed = a.recipientName.trim();
    const signed = email
      ? await signedPerson(ctx, email)
      : { name: "", email, title: "", signedAt: null, signed: false, signedDates: {} as Record<string, number>, ndaSignedAt: null, roleKey: null, code: "" };
    const who = { name: signed.name || typed, email, title: signed.title, ndaSignedAt: signed.ndaSignedAt, code: signed.code };
    const facts = await currentFacts(ctx);
    const docs = [];
    for (const id of a.documentIds.slice(0, 30)) {
      const doc = await ctx.db.get(id);
      if (!doc || !canReadDocument(viewer, doc, viewer.policy)) continue;
      const base = applyOrgFacts((doc.content ?? "").trim(), doc.ref, facts);
      docs.push({
        id,
        title: doc.title,
        ref: doc.ref,
        content: base
          ? fillForPerson(base, { ...who, signedAt: signed.signedDates[doc.ref] ?? null }, { name: viewer.name, title: viewer.title || "" })
          : "",
      });
    }
    return {
      person: { name: who.name, title: who.title, signed: signed.signed, signedAt: signed.signedAt },
      documents: docs,
    };
  },
});

export const packEmailResult = internalMutation({
  args: { email: v.string(), error: v.string(), sender: v.string() },
  handler: async (ctx, a) => {
    await ctx.db.insert("notifications", { title: "A document pack could not be emailed", body: `The email to ${a.email} failed: ${a.error}. The links were created; copy them from each document's Sharing panel.`, kind: "reminder", link: "/library", audienceRole: "ceo", readBy: [], createdAt: Date.now() });
  },
});

export const emailPack = internalAction({
  args: {
    name: v.string(),
    email: v.string(),
    sender: v.string(),
    senderId: v.optional(v.id("users")),
    purpose: v.optional(v.string()),
    message: v.optional(v.string()),
    days: v.number(),
    items: v.array(v.object({ title: v.string(), ref: v.string(), token: v.string(), note: v.string() })),
    forwarded: v.optional(v.boolean()),
    calendar: v.optional(v.object({ date: v.string(), documents: v.array(v.object({ ref: v.string(), title: v.string(), url: v.string() })) })),
  },
  handler: async (ctx, a) => {
    const site = siteUrl();
    const links = a.items.map((i) => ({ label: i.title, note: i.note, url: `${site}/s/${i.token}` }));
    const count = a.items.length === 1 ? "a document" : `${a.items.length} documents`;
    const paragraphs = [
      `Hello ${a.name},`,
      a.forwarded
        ? `${a.sender} of The Gathering & Co. has forwarded ${count} to you.`
        : `${a.sender} of The Gathering & Co. has shared ${count} with you.`,
      ...(a.message ? [a.message] : []),
      "Open each one from its link below. You can read it online and download it; no account or password is needed.",
      ...(a.calendar ? [`A calendar reminder for ${new Date(`${a.calendar.date}T09:00:00+03:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} is attached, and the same entry is on your Knowledge Hub calendar.`] : []),
    ];
    // A calendar invite the reader's own email app (Gmail, Outlook, Apple Calendar) can add in one tap.
    const ics = a.calendar && a.calendar.documents.length
      ? buildIcs({
          uid: `pack-${a.items[0].token}`,
          title: `Review: ${a.purpose ?? "documents"} from The Gathering & Co.`.slice(0, 180),
          description: [
            `${count} from ${a.sender} of The Gathering & Co.`,
            ...a.calendar.documents.map((d) => `${d.title} (${d.ref}): ${d.url}`),
            "",
            `The links expire in ${a.days} days.`,
          ].join("\n"),
          date: a.calendar.date,
          url: a.calendar.documents[0]?.url,
          organizerName: `${a.sender} (The Gathering & Co.)`,
          organizerEmail: "noreply@thegatheringandco.online",
          attendees: [{ name: a.name, email: a.email }],
          reminderMinutes: 540,
        })
      : null;
    const subject = `${a.forwarded ? "Fwd: " : ""}${a.items.length === 1 ? "A document" : "Documents"} for you from The Gathering & Co.`;
    const error = await sendEmail({
      to: a.email,
      subject,
      html: brandedEmail({ eyebrow: a.forwarded ? "Forwarded to you" : "Shared with you", heading: a.items.length === 1 ? a.items[0].title : "Your documents from The Gathering & Co.", paragraphs, links, footnote: `These links are personal to you and expire in ${a.days} days. Please don't forward them. Questions: hello@thegatheringandco.online.` }),
      text: [...paragraphs, "", ...links.map((l) => `${l.label}: ${l.url}`)].join("\n"),
      attachments: ics ? [{ filename: "the-gathering-review.ics", content: toBase64(ics) }] : undefined,
    });
    if (error) await ctx.runMutation(internal.sharing.packEmailResult, { email: a.email, error, sender: a.sender });
    await ctx.runMutation(internal.mailLog.record, {
      kind: "pack",
      toName: a.name,
      toEmail: a.email,
      subject,
      sentBy: a.sender,
      sentById: a.senderId,
      error: error ?? undefined,
      documents: a.items.map((i) => ({ ref: i.ref, title: i.title, action: "read" as const })),
      packLabel: a.purpose,
    });
  },
});

/** Everything about how a document has been shared. */
export const history = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return null;
    const doc = await ctx.db.get(documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) return null;
    const links = await ctx.db.query("shareLinks").withIndex("by_document", (q) => q.eq("documentId", documentId)).take(200);
    const events = await ctx.db.query("shareEvents").withIndex("by_document", (q) => q.eq("documentId", documentId)).order("desc").take(200);
    const grants = await ctx.db.query("portalAccess").withIndex("by_document", (q) => q.eq("documentId", documentId)).take(200);
    const partners = await Promise.all(grants.map(async (g) => ({ id: g._id, userId: g.userId, name: (await ctx.db.get(g.userId))?.name ?? "Partner", grantedAt: g.grantedAt })));
    const now = Date.now();
    return {
      links: links.sort((a, b) => b.createdAt - a.createdAt).map((l) => ({ id: l._id, token: l.token, label: l.label ?? null, recipientEmail: l.recipientEmail ?? null, expiresAt: l.expiresAt, active: !l.revoked && l.expiresAt > now, revoked: l.revoked, allowDownload: l.allowDownload === true, views: l.views, lastViewedAt: l.lastViewedAt ?? null, createdBy: l.createdBy })),
      events: events.map((e) => ({ id: e._id, kind: e.kind, detail: e.detail, by: e.by ?? null, at: e.at })),
      partners,
    };
  },
});

/** Public: read a shared document through its link. No account needed. */
export const openLink = query({
  args: { token: v.string() },
  handler: async (ctx, { token: t }) => {
    if (!/^[a-f0-9]{48}$/.test(t)) return { state: "invalid" as const };
    const link = await ctx.db.query("shareLinks").withIndex("by_token", (q) => q.eq("token", t)).first();
    if (!link) return { state: "invalid" as const };
    if (link.revoked) return { state: "revoked" as const };
    if (link.expiresAt < Date.now()) return { state: "expired" as const };
    const doc = await ctx.db.get(link.documentId);
    if (!doc) return { state: "invalid" as const };
    return {
      state: "ok" as const,
      expiresAt: link.expiresAt,
      // Files are only handed out when the Super Administrator allowed downloads for this link.
      allowDownload: link.allowDownload === true,
      doc: { title: doc.title, ref: doc.ref, version: doc.version, status: doc.status, classification: doc.classification, owner: doc.owner, department: doc.department, category: doc.category, description: doc.description, content: link.filledContent ?? doc.content ?? "", files: link.allowDownload ? (doc.files ?? []) : [], lastModifiedAt: doc.lastModifiedAt },
      currentFileUrl: link.allowDownload && doc.currentFile ? await ctx.storage.getUrl(doc.currentFile.storageId) : null,
    };
  },
});

export const recordOpen = mutation({
  args: { token: v.string(), userAgent: v.optional(v.string()) },
  handler: async (ctx, { token: t, userAgent }) => {
    const link = await ctx.db.query("shareLinks").withIndex("by_token", (q) => q.eq("token", t)).first();
    if (!link || link.revoked || link.expiresAt < Date.now()) return;
    await ctx.db.patch(link._id, { views: link.views + 1, lastViewedAt: Date.now() });
    const ua = (userAgent ?? "").slice(0, 120);
    const device = /Mobile|Android|iPhone/i.test(ua) ? "phone" : "computer";
    await event(ctx, link.documentId, "link_opened", `Link${link.label ? ` "${link.label}"` : ""}${link.recipientEmail ? ` (${link.recipientEmail})` : ""} opened on a ${device}`);
  },
});

// ---------------------------------------------------------------- Partner portal

export const partnerAccounts = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "partnerships"].includes(viewer.role)) return [];
    const users = await ctx.db.query("users").take(1000);
    return users.filter((u) => u.role === "partner" && !u.accessRevoked).map((u) => ({ _id: u._id, name: u.name || u.email || "Partner", email: u.email ?? "" }));
  },
});

export const grantPortal = mutation({
  args: { documentId: v.id("documents"), userId: v.id("users") },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "partnerships"].includes(viewer.role)) throw new Error("Only administrators and partnerships can share with partners.");
    const doc = await ctx.db.get(a.documentId);
    const user = await ctx.db.get(a.userId);
    if (!doc || !user || user.role !== "partner") throw new Error("Choose a partner account.");
    if (doc.classification === "restricted") throw new Error("Restricted records can't be shared through the portal.");
    const existing = await ctx.db.query("portalAccess").withIndex("by_user", (q) => q.eq("userId", a.userId)).filter((q) => q.eq(q.field("documentId"), a.documentId)).first();
    if (existing) return { ok: true };
    await ctx.db.insert("portalAccess", { userId: a.userId, documentId: a.documentId, grantedBy: viewer.name, grantedAt: Date.now() });
    await event(ctx, a.documentId, "portal_granted", `Shared in the portal with ${user.name || user.email}`, viewer.name);
    return { ok: true };
  },
});

export const revokePortal = mutation({
  args: { grantId: v.id("portalAccess") },
  handler: async (ctx, { grantId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "partnerships"].includes(viewer.role)) throw new Error("Not allowed.");
    const g = await ctx.db.get(grantId);
    if (!g) return { ok: true };
    const user = await ctx.db.get(g.userId);
    await ctx.db.delete(grantId);
    await event(ctx, g.documentId, "portal_revoked", `Removed from the portal for ${user?.name || user?.email || "a partner"}`, viewer.name);
    return { ok: true };
  },
});

/** For partner accounts: the documents shared with them. */
export const portalDocuments = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const grants = await ctx.db.query("portalAccess").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(500);
    const out = [];
    for (const g of grants) {
      const d = await ctx.db.get(g.documentId);
      if (d && d.status !== "archived") out.push({ id: d._id, ref: d.ref, title: d.title, description: d.description, version: d.version, grantedAt: g.grantedAt });
    }
    return out.sort((a, b) => b.grantedAt - a.grantedAt);
  },
});

export const portalDocument = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const grant = await ctx.db.query("portalAccess").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).filter((q) => q.eq(q.field("documentId"), documentId)).first();
    if (!grant) return null;
    const doc = await ctx.db.get(documentId);
    if (!doc) return null;
    return {
      title: doc.title, ref: doc.ref, version: doc.version, status: doc.status, classification: doc.classification, owner: doc.owner, department: doc.department, category: doc.category, description: doc.description, content: doc.content ?? "", files: doc.files ?? [], lastModifiedAt: doc.lastModifiedAt,
      currentFileUrl: doc.currentFile ? await ctx.storage.getUrl(doc.currentFile.storageId) : null,
    };
  },
});
