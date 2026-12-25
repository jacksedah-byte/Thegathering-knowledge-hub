import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { getViewer, logAudit } from "./access";
import { event, SHARERS } from "./sharing";
import { hashContent } from "./signatures";
import { currentFacts } from "./orgSync";
import { packDraft, packPerson, standardPackText } from "./starters";
import { findFields } from "../lib/merge-fields";
import { packForCapacity, ROLE_PACK_BY_KEY } from "../lib/role-packs";

/**
 * Review and edit one document of one person's pack: before it is sent (saved as a draft that the
 * pack uses), or after it is sent while it is still unsigned (the signing link or reading link
 * then shows the edited text).
 */

type Stage =
  | { kind: "draft"; draft: Doc<"starterPackDrafts"> | null }
  | { kind: "awaiting"; request: Doc<"signatureRequests">; signer: Doc<"signatureSigners"> }
  | { kind: "signed"; request: Doc<"signatureRequests"> }
  | { kind: "shared"; link: Doc<"shareLinks"> };

async function stageFor(ctx: QueryCtx, email: string, doc: Doc<"documents">): Promise<Stage> {
  const signers = await ctx.db.query("signatureSigners").withIndex("by_email", (q) => q.eq("email", email)).collect();
  let awaiting: Stage | null = null;
  for (const s of signers.sort((a, b) => b._creationTime - a._creationTime)) {
    const request = await ctx.db.get(s.requestId);
    if (!request || request.documentId !== doc._id) continue;
    if (s.status === "signed") return { kind: "signed", request };
    if (!awaiting && s.status === "pending" && request.status === "pending") awaiting = { kind: "awaiting", request, signer: s };
  }
  if (awaiting) return awaiting;
  const links = await ctx.db.query("shareLinks").withIndex("by_document", (q) => q.eq("documentId", doc._id)).collect();
  const link = links.filter((l) => l.recipientEmail === email && !l.revoked && l.expiresAt > Date.now()).sort((a, b) => b.createdAt - a.createdAt)[0];
  if (link) return { kind: "shared", link };
  return { kind: "draft", draft: await packDraft(ctx, email, doc._id) };
}

async function standardFor(ctx: QueryCtx, doc: Doc<"documents">, email: string, name: string, roleKey: string | undefined, viewer: { name: string; title?: string }) {
  const pack = (roleKey && ROLE_PACK_BY_KEY[roleKey]) || packForCapacity(undefined) || ROLE_PACK_BY_KEY["team-member"];
  const person = await packPerson(ctx, email, name, pack);
  return standardPackText(doc, await currentFacts(ctx), person, { name: viewer.name, title: viewer.title ?? "" });
}

const STAGE_NOTE: Record<Stage["kind"], string> = {
  draft: "Not sent yet. Your edits are saved for this person and used when the pack goes out.",
  awaiting: "Sent and waiting for their signature. Saving changes the text they sign; the link they have stays the same.",
  shared: "Sent to read. Saving changes what their reading link shows.",
  signed: "Already signed, so it can no longer be changed. Send a new version from the library if something needs correcting.",
};

export const get = query({
  args: { email: v.string(), name: v.string(), roleKey: v.optional(v.string()), documentId: v.id("documents") },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return null;
    const doc = await ctx.db.get(a.documentId);
    if (!doc) return null;
    const email = a.email.trim().toLowerCase();
    const stage = await stageFor(ctx, email, doc);
    const standard = await standardFor(ctx, doc, email, a.name, a.roleKey, viewer);
    const content =
      stage.kind === "awaiting" || stage.kind === "signed" ? stage.request.contentSnapshot
      : stage.kind === "shared" ? (stage.link.filledContent ?? standard.content)
      : (stage.draft?.content ?? standard.content);
    return {
      title: doc.title,
      ref: doc.ref,
      action: standard.action,
      stage: stage.kind,
      note: STAGE_NOTE[stage.kind],
      editable: stage.kind !== "signed",
      edited: content.trim() !== standard.content.trim(),
      content,
      standard: standard.content,
      openFields: findFields(content).map((f) => ({ key: f.key, label: f.label, context: f.context, count: f.count, options: f.options })),
      updatedAt: stage.kind === "draft" ? (stage.draft?.updatedAt ?? null) : null,
      updatedBy: stage.kind === "draft" ? (stage.draft?.updatedBy ?? null) : null,
    };
  },
});

async function apply(ctx: MutationCtx, a: { email: string; documentId: Id<"documents"> }, content: string, viewerName: string, reset: boolean) {
  const doc = await ctx.db.get(a.documentId);
  if (!doc) throw new Error("That document no longer exists.");
  const email = a.email.trim().toLowerCase();
  const stage = await stageFor(ctx, email, doc);
  const now = Date.now();
  switch (stage.kind) {
    case "signed":
      throw new Error("This document is already signed, so it can't be changed.");
    case "draft":
      if (reset) { if (stage.draft) await ctx.db.delete(stage.draft._id); }
      else if (stage.draft) await ctx.db.patch(stage.draft._id, { content, version: doc.version, updatedBy: viewerName, updatedAt: now });
      else await ctx.db.insert("starterPackDrafts", { email, documentId: doc._id, ref: doc.ref, content, version: doc.version, updatedBy: viewerName, updatedAt: now });
      break;
    case "awaiting":
      await ctx.db.patch(stage.request._id, { contentSnapshot: content, contentHash: hashContent(content) });
      await event(ctx, doc._id, "edit", `Text edited for ${email} before they signed`, viewerName);
      break;
    case "shared":
      await ctx.db.patch(stage.link._id, { filledContent: content, filledFor: email, filledAt: now });
      await event(ctx, doc._id, "edit", `Text edited for ${email}'s reading link`, viewerName);
      break;
  }
  return stage.kind;
}

export const save = mutation({
  args: { email: v.string(), documentId: v.id("documents"), content: v.string() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) throw new Error("Your role can't edit documents for new starters.");
    const content = a.content.replace(/\r\n/g, "\n").trim();
    if (!content) throw new Error("The document can't be empty.");
    if (content.length > 400_000) throw new Error("That document is too long to save.");
    const stage = await apply(ctx, a, content, viewer.name, false);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "starter.document_edited", targetType: "person", targetId: a.email.toLowerCase(), detail: `${String(a.documentId)} (${stage})` });
    return { stage };
  },
});

/** Back to the standard text for this person. */
export const reset = mutation({
  args: { email: v.string(), name: v.string(), roleKey: v.optional(v.string()), documentId: v.id("documents") },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) throw new Error("Your role can't edit documents for new starters.");
    const doc = await ctx.db.get(a.documentId);
    if (!doc) throw new Error("That document no longer exists.");
    const standard = await standardFor(ctx, doc, a.email.trim().toLowerCase(), a.name, a.roleKey, viewer);
    const stage = await apply(ctx, a, standard.content, viewer.name, true);
    return { stage };
  },
});

/** Which documents have a reviewed version waiting for this person, for the badges in the pack. */
export const drafts = query({
  args: { email: v.string() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return [];
    const rows = await ctx.db.query("starterPackDrafts").withIndex("by_email", (q) => q.eq("email", a.email.trim().toLowerCase())).collect();
    return rows.map((r) => String(r.documentId));
  },
});
