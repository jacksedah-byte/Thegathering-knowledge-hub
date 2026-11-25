/** Sharing outside the team: expiring links with an open log, the partner portal, and each document's sharing history. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { canReadDocument, getViewer, logAudit } from "./access";
import { brandedEmail, sendEmail, siteUrl } from "./emails";
import { STAGE_BY_KEY, needsSignature, stagesFor } from "../lib/stages";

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
  args: { documentId: v.id("documents"), days: v.number(), label: v.optional(v.string()), recipientEmail: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const { viewer, doc } = await canShare(ctx, a.documentId);
    const days = Math.min(Math.max(Math.round(a.days), 1), 90);
    const t = token();
    const now = Date.now();
    await ctx.db.insert("shareLinks", { documentId: a.documentId, token: t, label: a.label?.trim() || undefined, recipientEmail: a.recipientEmail?.trim().toLowerCase() || undefined, expiresAt: now + days * 86_400_000, revoked: false, createdBy: viewer.name, createdById: viewer.userId, createdAt: now, views: 0 });
    await event(ctx, a.documentId, "link_created", `Link${a.label ? ` "${a.label.trim()}"` : ""}${a.recipientEmail ? ` for ${a.recipientEmail.trim()}` : ""}, expires in ${days} days`, viewer.name);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.link_created", targetType: "document", targetId: doc.ref, detail: `${days} days` });
    return { token: t };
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
  },
  handler: async (ctx, a) => {
    const name = a.recipientName.trim();
    const email = a.recipientEmail.trim().toLowerCase();
    if (name.length < 2) throw new Error("Add the person's name.");
    if (!EMAIL_RE.test(email)) throw new Error("That email address doesn't look right.");
    if (a.documentIds.length === 0) throw new Error("Choose at least one document.");
    if (a.documentIds.length > 30) throw new Error("Send up to 30 documents at a time.");
    const days = Math.min(Math.max(Math.round(a.days), 1), 90);
    const stage = a.purpose ? STAGE_BY_KEY[a.purpose] : undefined;
    const packName = a.packLabel?.trim().slice(0, 80) || stage?.label;
    const now = Date.now();
    const items: { title: string; ref: string; token: string; note: string }[] = [];
    let sender = "The Gathering & Co.";
    for (const id of [...new Set(a.documentIds)]) {
      const { viewer, doc } = await canShare(ctx, id);
      sender = viewer.name;
      const t = token();
      const label = `${packName ? `${packName} pack` : "Pack"} for ${name}`;
      await ctx.db.insert("shareLinks", { documentId: id, token: t, label, recipientEmail: email, expiresAt: now + days * 86_400_000, revoked: false, createdBy: viewer.name, createdById: viewer.userId, createdAt: now, views: 0 });
      await event(ctx, id, "email", `Sent to ${name} (${email})${packName ? ` in the ${packName} pack` : " in a pack"}; link expires in ${days} days`, viewer.name);
      await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.pack_sent", targetType: "document", targetId: doc.ref, detail: `${email}, ${days} days` });
      const beforeNda = stagesFor(doc).some((s) => STAGE_BY_KEY[s]?.beforeNda);
      items.push({ title: doc.title, ref: doc.ref, token: t, note: needsSignature(doc) ? "To read now. We will send this separately for your signature." : beforeNda ? doc.description.slice(0, 140) : doc.description.slice(0, 140) });
    }
    const me = await getViewer(ctx);
    await ctx.scheduler.runAfter(0, internal.sharing.emailPack, { name, email, sender, senderId: me?.userId, purpose: packName, message: a.message?.trim().slice(0, 1500) || undefined, days, items });
    return { sent: items.length };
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
  },
  handler: async (ctx, a) => {
    const site = siteUrl();
    const links = a.items.map((i) => ({ label: i.title, note: i.note, url: `${site}/s/${i.token}` }));
    const paragraphs = [
      `Hello ${a.name},`,
      `${a.sender} of The Gathering & Co. has shared ${a.items.length === 1 ? "a document" : `${a.items.length} documents`} with you.`,
      ...(a.message ? [a.message] : []),
      "Open each one from its link below. You can read it online and download it; no account or password is needed.",
    ];
    const error = await sendEmail({
      to: a.email,
      subject: `${a.items.length === 1 ? "A document" : "Documents"} for you from The Gathering & Co.`,
      html: brandedEmail({ eyebrow: "Shared with you", heading: a.items.length === 1 ? a.items[0].title : "Your documents from The Gathering & Co.", paragraphs, links, footnote: `These links are personal to you and expire in ${a.days} days. Please don't forward them. Questions: hello@thegatheringandco.online.` }),
      text: [...paragraphs, "", ...links.map((l) => `${l.label}: ${l.url}`)].join("\n"),
    });
    if (error) await ctx.runMutation(internal.sharing.packEmailResult, { email: a.email, error, sender: a.sender });
    await ctx.runMutation(internal.mailLog.record, {
      kind: "pack",
      toName: a.name,
      toEmail: a.email,
      subject: `${a.items.length === 1 ? "A document" : "Documents"} for you from The Gathering & Co.`,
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
      links: links.sort((a, b) => b.createdAt - a.createdAt).map((l) => ({ id: l._id, token: l.token, label: l.label ?? null, recipientEmail: l.recipientEmail ?? null, expiresAt: l.expiresAt, active: !l.revoked && l.expiresAt > now, revoked: l.revoked, views: l.views, lastViewedAt: l.lastViewedAt ?? null, createdBy: l.createdBy })),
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
      doc: { title: doc.title, ref: doc.ref, version: doc.version, status: doc.status, classification: doc.classification, owner: doc.owner, department: doc.department, category: doc.category, description: doc.description, content: doc.content ?? "", files: doc.files ?? [], lastModifiedAt: doc.lastModifiedAt },
      currentFileUrl: doc.currentFile ? await ctx.storage.getUrl(doc.currentFile.storageId) : null,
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
