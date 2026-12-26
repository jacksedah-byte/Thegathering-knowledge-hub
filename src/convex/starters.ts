import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { isOrgEmail, ORG_DOMAIN } from "./orgDomain";
import { joiningDays } from "./joining";
import type { Doc, Id } from "./_generated/dataModel";
import { getViewer, logAudit } from "./access";
import { brandedEmail, sendEmail, siteUrl } from "./emails";
import { canShare, event, SHARERS, token } from "./sharing";
import { hashContent, newToken } from "./signatures";
import { autoValues, fillFields, findFields, identityValues } from "../lib/merge-fields";
import { fillForPerson } from "../lib/person-fill";
import { signedPerson } from "./signerFacts";
import { needsSignature } from "../lib/stages";
import { applyOrgFacts } from "../lib/org-facts";
import { currentFacts } from "./orgSync";
import { packForCapacity, ROLE_PACK_BY_KEY, ROLE_PACKS, type RolePack } from "../lib/role-packs";

/**
 * New starters: people who have signed the NDA, each with the documents their role
 * needs next (to sign and to read), ready to send to them in one email.
 */

const NDA_REF = "TGC-PACK-005";
const isNda = (req: Doc<"signatureRequests">) => req.documentRef === NDA_REF || /non-?disclosure/i.test(req.documentTitle);

function packFor(roleKey: string | undefined, capacity: string | undefined): RolePack {
  return (roleKey && ROLE_PACK_BY_KEY[roleKey]) || packForCapacity(capacity) || ROLE_PACK_BY_KEY["team-member"];
}

/** The documents a role receives once the NDA is signed: the rest of the agreements, onboarding, and the role's own documents. */
function refsAfterNda(pack: RolePack) {
  const out: string[] = [];
  for (const step of pack.steps) {
    if (!["sign", "onboard", "role"].includes(step.key)) continue;
    for (const ref of step.refs) if (ref !== NDA_REF && !out.includes(ref)) out.push(ref);
  }
  return out;
}

export const queue = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return null;
    const requests = await ctx.db.query("signatureRequests").order("desc").take(3000);
    const ndas = requests.filter(isNda);
    const people = new Map<string, { name: string; email: string; capacity: string; roleKey?: string; signedAt: number }>();
    for (const req of ndas) {
      const signers = await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", req._id)).collect();
      for (const s of signers) {
        if (s.status !== "signed" || !s.signedAt) continue;
        const prev = people.get(s.email);
        if (!prev || prev.signedAt < s.signedAt) people.set(s.email, { name: s.signedName || s.name, email: s.email, capacity: s.capacity ?? "", roleKey: s.roleKey, signedAt: s.signedAt });
      }
    }
    const docCache = new Map<string, Doc<"documents"> | null>();
    const docFor = async (ref: string) => {
      if (!docCache.has(ref)) docCache.set(ref, (await ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", ref)).first()) ?? null);
      return docCache.get(ref)!;
    };
    const out = [];
    for (const person of people.values()) {
      const pack = packFor(person.roleKey, person.capacity);
      const theirSigners = await ctx.db.query("signatureSigners").withIndex("by_email", (q) => q.eq("email", person.email)).collect();
      const signedRefs = new Set<string>();
      const pendingRefs = new Set<string>();
      for (const s of theirSigners) {
        const req = requests.find((r) => r._id === s.requestId) ?? (await ctx.db.get(s.requestId));
        if (!req) continue;
        if (s.status === "signed") signedRefs.add(req.documentRef);
        else if (s.status === "pending" && req.status === "pending") pendingRefs.add(req.documentRef);
      }
      const sentPacks = await ctx.db.query("starterPacks").withIndex("by_email", (q) => q.eq("email", person.email)).order("desc").collect();
      const sharedRefs = new Set(sentPacks.flatMap((p) => p.documents.filter((d) => d.action === "read").map((d) => d.ref)));
      const items = [];
      for (const ref of refsAfterNda(pack)) {
        const doc = await docFor(ref);
        if (!doc || doc.status === "archived") continue;
        const action = needsSignature(doc) ? ("sign" as const) : ("read" as const);
        const state = signedRefs.has(ref) ? "signed" : pendingRefs.has(ref) ? "awaiting" : sharedRefs.has(ref) ? "sent" : "new";
        items.push({ id: doc._id, ref, title: doc.title, description: doc.description, action, state, approved: doc.status === "published" || doc.status === "approved" });
      }
      out.push({
        ...person,
        roleKey: pack.key,
        roleLabel: pack.label,
        items,
        lastSentAt: sentPacks[0]?.sentAt ?? null,
        lastSentBy: sentPacks[0]?.sentBy ?? null,
      });
    }
    return {
      roles: ROLE_PACKS.map((p) => ({ key: p.key, label: p.label, group: p.group })),
      people: out.sort((a, b) => Number(Boolean(a.lastSentAt)) - Number(Boolean(b.lastSentAt)) || b.signedAt - a.signedAt),
    };
  },
});

/** The documents for one role, for when the role is changed before sending. */
export const itemsForRole = query({
  args: { roleKey: v.string(), email: v.string() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return null;
    const pack = ROLE_PACK_BY_KEY[a.roleKey];
    if (!pack) return null;
    const items = [];
    for (const ref of refsAfterNda(pack)) {
      const doc = await ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", ref)).first();
      if (!doc || doc.status === "archived") continue;
      items.push({ id: doc._id, ref, title: doc.title, description: doc.description, action: needsSignature(doc) ? ("sign" as const) : ("read" as const), state: "new" as const, approved: doc.status === "published" || doc.status === "approved" });
    }
    return items;
  },
});

/** The person's details used to fill their documents, from what they gave when they signed. */
export async function packPerson(ctx: QueryCtx, email: string, name: string, pack: RolePack) {
  const signed = await signedPerson(ctx, email);
  return {
    signed,
    who: {
      name: signed.name || name,
      email,
      title: signed.title || pack.label,
      // Start dates and reference codes on their documents follow from their NDA.
      ndaSignedAt: signed.ndaSignedAt,
      code: signed.code,
    },
  };
}

type PackWho = Awaited<ReturnType<typeof packPerson>>;
type PackFacts = Awaited<ReturnType<typeof currentFacts>>;

/** The standard text of one document for one person: their details filled in, as it would be sent. */
export function standardPackText(doc: Doc<"documents">, facts: PackFacts, person: PackWho, sender: { name: string; title: string }) {
  return personaliseText((doc.content ?? "").trim(), doc, facts, person, sender);
}

/** Any text for one person's copy of a document (the library version, or a file uploaded for them): their details filled in. */
export function personaliseText(text: string, doc: Doc<"documents">, facts: PackFacts, person: PackWho, sender: { name: string; title: string }) {
  const { who, signed } = person;
  if (needsSignature(doc) && text) {
    const original = applyOrgFacts(text, doc.ref, facts);
    const fields = findFields(original);
    // A person's own name, email and role always come from the person, not typed text.
    const values = {
      ...autoValues(fields, { signers: [who], sender }),
      ...identityValues(fields, { signers: [{ name: who.name, email: who.email, title: who.title }], sender }),
    };
    const labels = new Map(fields.map((f) => [f.key, f.label]));
    return { action: "sign" as const, content: fillFields(original, values), fields: Object.entries(values).filter(([k]) => labels.has(k)).map(([k, value]) => ({ label: labels.get(k)!, value })) };
  }
  const base = applyOrgFacts(text, doc.ref, facts);
  return { action: (needsSignature(doc) ? "sign" : "read") as "sign" | "read", content: base ? fillForPerson(base, { ...who, signedAt: signed.signedDates[doc.ref] ?? null }, sender) : "", fields: [] as { label: string; value: string }[] };
}

/** A reviewed version saved for this person, if any. */
export async function packDraft(ctx: QueryCtx, email: string, documentId: Id<"documents">) {
  return await ctx.db.query("starterPackDrafts").withIndex("by_email_document", (q) => q.eq("email", email).eq("documentId", documentId)).first();
}

/** Who a pack comes from: a team member, or the Hub itself when it is sent automatically. */
export type PackSender = { name: string; title: string; userId: Id<"users"> };

/**
 * Builds a starter pack for one person: a signing request for each document to sign (filled in with
 * their details) and a personal reading link for the rest, then emails it. Used by Send pack and by
 * the automatic pack a new company address receives (joining.ts).
 */
export async function createStarterPack(
  ctx: MutationCtx,
  a: { name: string; email: string; pack: RolePack; documentIds: Id<"documents">[]; message?: string; days: number; sender: PackSender; dueAt?: number; auto?: boolean; skipAccessCheck?: boolean },
) {
  const { pack, sender: from } = a;
  const name = a.name.trim();
  const email = a.email.trim().toLowerCase();
  const ids = [...new Set(a.documentIds)];
  const days = Math.min(Math.max(Math.round(a.days), 1), 90);
  const now = Date.now();
  const toSign: { title: string; ref: string; url: string; signerId: Id<"signatureSigners"> }[] = [];
  const toRead: { title: string; ref: string; url: string }[] = [];
  const site = siteUrl();
  const facts = await currentFacts(ctx);
  // The details this person gave when they signed (their signed name, role and
  // signing date) are used in every document in the pack.
  const person = await packPerson(ctx, email, name, pack);
  const sender = { name: from.name, title: from.title || "" };
  const fromEmail = (await ctx.db.get(from.userId))?.email ?? undefined;
  for (const id of ids) {
    const doc = a.skipAccessCheck ? await ctx.db.get(id) : (await canShare(ctx, id)).doc;
    if (!doc) continue;
    const standard = standardPackText(doc, facts, person, sender);
    // A version reviewed for this person replaces the standard text; it is used once.
    const draft = await packDraft(ctx, email, doc._id);
    const content = draft?.content.trim() || standard.content;
    if (draft) await ctx.db.delete(draft._id);
    if (standard.action === "sign") {
      const requestId = await ctx.db.insert("signatureRequests", {
        documentId: doc._id,
        documentRef: doc.ref,
        documentTitle: doc.title,
        version: doc.version,
        contentSnapshot: content,
        contentHash: hashContent(content),
        message: a.message?.trim() || undefined,
        createdBy: from.name,
        createdById: from.userId,
        createdByEmail: fromEmail,
        createdAt: now,
        status: "pending",
        fields: standard.fields,
      });
      const t = newToken();
      const signerId = await ctx.db.insert("signatureSigners", { requestId, name, email, capacity: pack.label, roleKey: pack.key, order: 1, token: t, status: "pending" });
      toSign.push({ title: doc.title, ref: doc.ref, url: `${site}/sign/${t}`, signerId });
    } else {
      const t = token();
      await ctx.db.insert("shareLinks", {
        documentId: doc._id,
        token: t,
        label: `${pack.label} starter pack for ${name}`,
        recipientEmail: email,
        expiresAt: now + days * 86_400_000,
        revoked: false,
        createdBy: from.name,
        createdById: from.userId,
        createdAt: now,
        views: 0,
        ...(content ? { filledContent: content, filledFor: email, filledAt: now } : {}),
      });
      await event(ctx, doc._id, "email", `Sent to ${name} (${email}) in the ${pack.label} starter pack; link expires in ${days} days${draft ? " (reviewed and edited for them)" : ""}`, from.name);
      toRead.push({ title: doc.title, ref: doc.ref, url: `${site}/s/${t}` });
    }
  }
  const documents = [...toSign.map((d) => ({ ref: d.ref, title: d.title, action: "sign" as const })), ...toRead.map((d) => ({ ref: d.ref, title: d.title, action: "read" as const }))];
  await ctx.db.insert("starterPacks", { email, name, roleKey: pack.key, sentAt: now, sentBy: from.name, documents, dueAt: a.dueAt, auto: a.auto || undefined });
  await logAudit(ctx, { actor: from.name, actorId: from.userId, action: a.auto ? "starter.pack_auto" : "starter.pack_sent", targetType: "person", targetId: email, detail: `${pack.label}: ${toSign.length} to sign, ${toRead.length} to read${a.dueAt ? `; sign by ${new Date(a.dueAt).toISOString().slice(0, 10)}` : ""}` });
  await ctx.scheduler.runAfter(0, internal.starters.email, {
    name,
    email,
    role: pack.label,
    sender: from.name,
    senderId: from.userId,
    message: a.message?.trim().slice(0, 1500) || undefined,
    days,
    dueAt: a.dueAt,
    auto: a.auto || undefined,
    toSign: toSign.map(({ title, ref, url, signerId }) => ({ title, ref, url, signerId })),
    toRead,
  });
  return { toSign: toSign.length, toRead: toRead.length };
}

export const send = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    roleKey: v.string(),
    documentIds: v.array(v.id("documents")),
    message: v.optional(v.string()),
    days: v.number(),
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) throw new Error("Your role can't send documents outside the team.");
    const pack = ROLE_PACK_BY_KEY[a.roleKey];
    if (!pack) throw new Error("Choose the person's role.");
    const name = a.name.trim();
    const email = a.email.trim().toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Check the person's name and email.");
    // Documents to sign go to the person's company address only, never a personal one.
    if (!isOrgEmail(email)) {
      throw new Error(`Starter packs go to the person's company address (@${ORG_DOMAIN}). Invite them to the Hub with that address and their pack is sent to it automatically.`);
    }
    const ids = [...new Set(a.documentIds)];
    if (ids.length === 0) throw new Error("Choose at least one document.");
    if (ids.length > 40) throw new Error("Send up to 40 documents at a time.");
    const signingDays = await joiningDays(ctx);
    return await createStarterPack(ctx, {
      name, email, pack, documentIds: ids, message: a.message, days: a.days,
      sender: { name: viewer.name, title: viewer.title, userId: viewer.userId },
      dueAt: Date.now() + signingDays * 86_400_000,
    });
  },
});

const link = v.object({ title: v.string(), ref: v.string(), url: v.string() });

export const email = internalAction({
  args: {
    name: v.string(),
    email: v.string(),
    role: v.string(),
    sender: v.string(),
    senderId: v.id("users"),
    message: v.optional(v.string()),
    days: v.number(),
    dueAt: v.optional(v.number()),
    auto: v.optional(v.boolean()),
    toSign: v.array(v.object({ title: v.string(), ref: v.string(), url: v.string(), signerId: v.id("signatureSigners") })),
    toRead: v.array(link),
  },
  handler: async (ctx, a) => {
    const subject = `Your ${a.role} documents from The Gathering & Co.`;
    const due = a.dueAt ? new Date(a.dueAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" }) : null;
    const paragraphs = [
      `Hello ${a.name},`,
      a.auto
        ? `Welcome to The Gathering & Co. Now that your company email is set up, here is everything you need for your role as ${a.role}, all in one place.`
        : `${a.sender} has put together everything you need for your role as ${a.role}, all in one place.`,
      ...(a.message ? [a.message] : []),
      "Please sign the documents in the first section, then read the rest. When you sign in to the Knowledge Hub, the first thing you will see is a short guide to each document and why it matters.",
      ...(due && a.toSign.length ? [`Please sign everything by ${due}. If anything is still unsigned then, your access to the Hub is paused and we cannot continue with your appointment until it is signed.`] : []),
    ];
    const sections = [
      { title: `To sign (${a.toSign.length})`, intro: due ? `Open each one, read it and sign it online by ${due}.` : "Open each one, read it and sign it online.", links: a.toSign.map((d) => ({ label: d.title, note: d.ref, url: d.url })) },
      { title: `To read (${a.toRead.length})`, intro: `Read these before you start. The links expire in ${a.days} days.`, links: a.toRead.map((d) => ({ label: d.title, note: d.ref, url: d.url })) },
    ];
    const error = await sendEmail({
      to: a.email,
      subject,
      html: brandedEmail({ eyebrow: "Welcome pack", heading: `Your documents as ${a.role}`, paragraphs, sections, footnote: "These links are personal to you. Please don't forward them. Questions: hello@thegatheringandco.online." }),
      text: [...paragraphs, "", "TO SIGN", ...a.toSign.map((d) => `${d.title}: ${d.url}`), "", "TO READ", ...a.toRead.map((d) => `${d.title}: ${d.url}`)].join("\n"),
    });
    for (const d of a.toSign) await ctx.runMutation(internal.signatures.recordEmail, { signerId: d.signerId, error: error ?? undefined });
    await ctx.runMutation(internal.mailLog.record, {
      kind: "starter-pack",
      toName: a.name,
      toEmail: a.email,
      subject,
      sentBy: a.sender,
      sentById: a.senderId,
      error: error ?? undefined,
      documents: [...a.toSign.map((d) => ({ ref: d.ref, title: d.title, action: "sign" as const })), ...a.toRead.map((d) => ({ ref: d.ref, title: d.title, action: "read" as const }))],
      packLabel: a.role,
      signerIds: a.toSign.map((d) => d.signerId),
    });
  },
});
