/**
 * Sign-off: the approver (the CEO or an administrator) reviews a company document and signs it
 * in the Hub. The sign-off records their signature and the date, sets when the document takes
 * effect, fills the document's [effective date] placeholders, publishes it and refreshes its
 * branded Word file. A new version of the document needs a new sign-off.
 */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { canReadDocument, getViewer, logAudit } from "./access";
import { hashContent } from "./signatures";
import { afterPublishing } from "./tgcEvents";
import { longDate, needsSignOff } from "../lib/sign-off";

const APPROVERS = ["admin", "ceo"];
const DAY = 86_400_000;

/** The current, unrevoked sign-off for a document's current version. */
export async function currentSignOff(ctx: QueryCtx | MutationCtx, doc: Doc<"documents">) {
  const rows = await ctx.db.query("documentSignOffs").withIndex("by_document", (q) => q.eq("documentId", doc._id)).collect();
  return rows.filter((r) => r.version === doc.version && !r.revokedAt).sort((a, b) => b.signedAt - a.signedAt)[0] ?? null;
}

/** Midnight at the start of a YYYY-MM-DD day in Nairobi (UTC+3, no daylight saving). */
function nairobiMidnight(day: string) {
  return Date.parse(`${day}T00:00:00+03:00`);
}

/** Everything the sign-off block on a document needs. */
export const forDocument = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const doc = await ctx.db.get(documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) return null;
    const needed = needsSignOff(doc);
    const so = await currentSignOff(ctx, doc);
    const reviewers = (doc.approvalChain ?? []).filter((c) => c.status === "approved").map((c) => ({ name: c.name, at: c.at ?? null }));
    const canSign = APPROVERS.includes(viewer.role);
    const saved = canSign ? await ctx.db.query("savedSignatures").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first() : null;
    const history = (await ctx.db.query("documentSignOffs").withIndex("by_document", (q) => q.eq("documentId", doc._id)).collect())
      .filter((r) => r.version !== doc.version || r.revokedAt)
      .sort((a, b) => b.signedAt - a.signedAt)
      .slice(0, 10)
      .map((r) => ({ version: r.version, name: r.name, signedAt: r.signedAt, effectiveAt: r.effectiveAt, revoked: Boolean(r.revokedAt) }));
    return {
      needed,
      version: doc.version,
      status: doc.status,
      preparedBy: doc.owner,
      department: doc.department,
      reviewDate: doc.reviewDate ?? null,
      reviewers,
      signOff: so
        ? {
            id: so._id,
            name: so.name,
            title: so.title,
            signature: so.signature ?? null,
            signatureType: so.signatureType,
            signedAt: so.signedAt,
            effectiveAt: so.effectiveAt,
            note: so.note ?? "",
            changedSince: so.contentHash !== hashContent(doc.content ?? ""),
          }
        : null,
      history,
      canSign,
      me: canSign ? { name: viewer.name, title: viewer.title || (viewer.role === "admin" ? "Administrator" : "Chief Executive Officer") } : null,
      hasSaved: Boolean(saved),
      savedImage: saved?.image ?? null,
    };
  },
});

/** Sign off the current version: records the signature, sets the effective date and publishes. */
export const sign = mutation({
  args: {
    documentId: v.id("documents"),
    method: v.union(v.literal("saved"), v.literal("image"), v.literal("typed")),
    /** PNG data URL for a drawn or photographed signature. */
    image: v.optional(v.string()),
    /** The name as signed (typed signature), or the signer's name to show. */
    name: v.string(),
    title: v.string(),
    /** "now", or a later day (YYYY-MM-DD) when the document takes effect. */
    effective: v.string(),
    note: v.optional(v.string()),
    publish: v.boolean(),
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !APPROVERS.includes(viewer.role)) throw new Error("Only the CEO or an administrator can sign off documents.");
    const doc = await ctx.db.get(a.documentId);
    if (!doc) throw new Error("Document not found.");
    if (!needsSignOff(doc)) throw new Error("This document isn't signed off here: agreements are signed with Send for signature, and templates aren't signed off.");
    if (await currentSignOff(ctx, doc)) throw new Error(`Version ${doc.version} is already signed off.`);
    const name = a.name.trim().slice(0, 120);
    if (name.length < 2) throw new Error("Type your full name.");
    const title = a.title.trim().slice(0, 120);
    let signature: string | undefined;
    if (a.method === "saved") {
      const saved = await ctx.db.query("savedSignatures").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
      if (!saved) throw new Error("You haven't saved a signature yet. Draw one, upload a photo or type your name.");
      signature = saved.image;
    } else if (a.method === "image") {
      const img = a.image ?? "";
      if (!img.startsWith("data:image/png;base64,") || img.length > 300_000) throw new Error("Draw your signature or upload a photo of it.");
      signature = img;
    }
    const now = Date.now();
    let effectiveAt = now;
    if (a.effective !== "now") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.effective)) throw new Error("Choose the date the document takes effect.");
      const day = nairobiMidnight(a.effective);
      if (day > now + 366 * DAY) throw new Error("Choose a date within the next year.");
      effectiveAt = Math.max(day, now);
    }
    const effectiveDay = new Date(effectiveAt + 3 * 3_600_000).toISOString().slice(0, 10);
    await ctx.db.insert("documentSignOffs", {
      documentId: doc._id,
      ref: doc.ref,
      version: doc.version,
      userId: viewer.userId,
      name,
      title,
      email: viewer.email,
      signature,
      signatureType: signature ? "image" : "typed",
      signedAt: now,
      effectiveAt,
      note: a.note?.trim().slice(0, 500) || undefined,
      contentHash: hashContent(doc.content ?? ""),
    });
    const approvedBy = title ? `${name}, ${title}` : name;
    const publishNow = a.publish && doc.status !== "published";
    await ctx.db.patch(doc._id, {
      approvedBy,
      approvedAt: now,
      approvalAuthority: approvedBy,
      effectiveDate: effectiveDay,
      ...(publishNow ? { status: "published" as const, publishedAt: now } : doc.status === "published" ? {} : { status: "approved" as const }),
      lastModifiedAt: now,
      lastModifiedBy: viewer.name,
    });
    await ctx.db.insert("approvals", {
      documentId: doc._id,
      reviewer: viewer.name,
      reviewerId: viewer.userId,
      decision: "approved",
      comments: `Signed off. Takes effect ${longDate(effectiveAt)}.${a.note?.trim() ? ` ${a.note.trim()}` : ""}`,
      version: doc.version,
      createdAt: now,
    });
    await ctx.scheduler.runAfter(0, internal.docGenNode.regenerate, { documentId: doc._id });
    if (publishNow) await afterPublishing(ctx, { ...doc, status: "published" });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.signed_off",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version}; effective ${longDate(effectiveAt)}${publishNow ? "; published" : ""}`,
    });
    await ctx.db.insert("notifications", {
      title: `Signed off: ${doc.title}`,
      body: `${approvedBy} signed off ${doc.ref} v${doc.version}. It takes effect ${longDate(effectiveAt)}.`,
      kind: "publication",
      link: `/documents/${doc._id}`,
      audienceRole: doc.classification === "internal" ? undefined : "ops",
      readBy: [],
      createdAt: now,
    });
    return { effectiveAt, published: publishNow || doc.status === "published" };
  },
});

/** Withdraw a sign-off made by mistake; the document can then be signed off again. */
export const revoke = mutation({
  args: { documentId: v.id("documents"), reason: v.string() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !APPROVERS.includes(viewer.role)) throw new Error("Only the CEO or an administrator can withdraw a sign-off.");
    const doc = await ctx.db.get(a.documentId);
    if (!doc) throw new Error("Document not found.");
    const so = await currentSignOff(ctx, doc);
    if (!so) throw new Error("There is no sign-off to withdraw.");
    const reason = a.reason.trim();
    if (reason.length < 3) throw new Error("Say why the sign-off is being withdrawn.");
    await ctx.db.patch(so._id, { revokedAt: Date.now(), revokedBy: viewer.name });
    await ctx.db.patch(doc._id, { effectiveDate: undefined, approvalAuthority: undefined, lastModifiedAt: Date.now(), lastModifiedBy: viewer.name });
    await ctx.scheduler.runAfter(0, internal.docGenNode.regenerate, { documentId: doc._id });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.sign_off_withdrawn", targetType: "document", targetId: doc.ref, detail: `v${doc.version}: ${reason.slice(0, 300)}` });
  },
});

/** Company documents whose current version is waiting for sign-off, for the approver's list. */
export const waiting = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !APPROVERS.includes(viewer.role)) return null;
    const docs = await ctx.db.query("documents").take(3000);
    const signed = new Map<Id<"documents">, Set<string>>();
    for (const r of await ctx.db.query("documentSignOffs").take(5000)) {
      if (r.revokedAt) continue;
      if (!signed.has(r.documentId)) signed.set(r.documentId, new Set());
      signed.get(r.documentId)!.add(r.version);
    }
    const out = docs
      .filter((d) => needsSignOff(d) && !signed.get(d._id)?.has(d.version))
      .map((d) => ({ id: d._id, ref: d.ref, title: d.title, category: d.category, version: d.version, status: d.status, changedAt: d.lastModifiedAt }))
      .sort((a, b) => (a.status === "published" ? 1 : 0) - (b.status === "published" ? 1 : 0) || b.changedAt - a.changedAt);
    return { count: out.length, items: out.slice(0, 400) };
  },
});
