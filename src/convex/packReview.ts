import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { getViewer, logAudit } from "./access";
import { event, SHARERS } from "./sharing";
import { hashContent } from "./signatures";
import { currentFacts } from "./orgSync";
import { packDraft, packPerson, personaliseText, standardPackText } from "./starters";
import { fillOrgSignature } from "../lib/org-signature";
import { fillFields } from "../lib/merge-fields";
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
    const saved = await ctx.db.query("savedSignatures").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    return {
      me: { name: viewer.name, title: viewer.title ?? "", savedImage: saved?.image ?? null },
      orgSigned: /!\[Signature of [^\]]+\]\(|\(signed electronically\)/.test(content),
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

async function currentText(ctx: QueryCtx, email: string, name: string, roleKey: string | undefined, doc: Doc<"documents">, viewer: { name: string; title?: string }) {
  const stage = await stageFor(ctx, email, doc);
  if (stage.kind === "awaiting" || stage.kind === "signed") return { stage: stage.kind, text: stage.request.contentSnapshot };
  if (stage.kind === "shared") return { stage: stage.kind, text: stage.link.filledContent ?? (await standardFor(ctx, doc, email, name, roleKey, viewer)).content };
  return { stage: stage.kind, text: stage.draft?.content ?? (await standardFor(ctx, doc, email, name, roleKey, viewer)).content };
}

async function requireSharer(ctx: QueryCtx | MutationCtx) {
  const viewer = await getViewer(ctx);
  if (!viewer || !SHARERS.includes(viewer.role)) throw new Error("Your role can't edit documents for new starters.");
  return viewer;
}

const longDate = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });

/** Use an uploaded file (already turned into text) as this person's copy, with their details filled in. */
export const importText = mutation({
  args: { email: v.string(), name: v.string(), roleKey: v.optional(v.string()), documentId: v.id("documents"), text: v.string(), fileName: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const viewer = await requireSharer(ctx);
    const doc = await ctx.db.get(a.documentId);
    if (!doc) throw new Error("That document no longer exists.");
    const raw = a.text.replace(/\r\n/g, "\n").trim();
    if (raw.length < 20) throw new Error("That file has no readable text. Upload a Word file (.docx), Markdown or plain text.");
    if (raw.length > 400_000) throw new Error("That file is too long.");
    const email = a.email.trim().toLowerCase();
    const pack = (a.roleKey && ROLE_PACK_BY_KEY[a.roleKey]) || ROLE_PACK_BY_KEY["team-member"];
    const person = await packPerson(ctx, email, a.name, pack);
    const filled = personaliseText(raw, doc, await currentFacts(ctx), person, { name: viewer.name, title: viewer.title ?? "" });
    const stage = await apply(ctx, { email, documentId: doc._id }, filled.content, viewer.name, false);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "starter.document_uploaded", targetType: "person", targetId: email, detail: `${doc.ref}${a.fileName ? ` from ${a.fileName.slice(0, 120)}` : ""} (${stage})` });
    return { stage, open: findFields(filled.content).length };
  },
});

/** Sign for The Gathering & Co. on this person's copy, before it goes to them to sign. */
export const signForOrg = mutation({
  args: { email: v.string(), name: v.string(), roleKey: v.optional(v.string()), documentId: v.id("documents"), signerName: v.string(), signerTitle: v.string(), storageId: v.optional(v.id("_storage")), date: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) throw new Error("Only the Super Administrator or CEO can sign for The Gathering & Co.");
    const doc = await ctx.db.get(a.documentId);
    if (!doc) throw new Error("That document no longer exists.");
    const email = a.email.trim().toLowerCase();
    const signerName = a.signerName.trim();
    if (signerName.length < 2) throw new Error("Add the name of the person signing.");
    const imageUrl = a.storageId ? await ctx.storage.getUrl(a.storageId) : null;
    const cur = await currentText(ctx, email, a.name, a.roleKey, doc, viewer);
    if (cur.stage === "signed") throw new Error("This document is already signed, so it can't be changed.");
    const date = a.date?.trim() || longDate(Date.now());
    const { text } = fillOrgSignature(cur.text, { imageUrl, name: signerName, title: a.signerTitle.trim(), date });
    const stage = await apply(ctx, { email, documentId: doc._id }, text, viewer.name, false);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "starter.org_signed", targetType: "person", targetId: email, detail: `${doc.ref} signed for The Gathering & Co. by ${signerName} (${stage})` });
    return { stage };
  },
});

/** Every blank still open across this person's documents, so their details can be typed once for the whole pack. */
export const packFields = query({
  args: { email: v.string(), name: v.string(), roleKey: v.optional(v.string()), documentIds: v.array(v.id("documents")) },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !SHARERS.includes(viewer.role)) return null;
    const email = a.email.trim().toLowerCase();
    const byKey = new Map<string, { key: string; label: string; options: string[]; docs: string[]; context: string }>();
    const docs: { id: string; ref: string; title: string; stage: string; open: number }[] = [];
    for (const id of a.documentIds.slice(0, 40)) {
      const doc = await ctx.db.get(id);
      if (!doc) continue;
      const cur = await currentText(ctx, email, a.name, a.roleKey, doc, viewer);
      const fields = cur.stage === "signed" ? [] : findFields(cur.text);
      docs.push({ id: String(doc._id), ref: doc.ref, title: doc.title, stage: cur.stage, open: fields.length });
      for (const f of fields) {
        const row = byKey.get(f.key) ?? { key: f.key, label: f.label, options: f.options, docs: [], context: f.context };
        if (!row.docs.includes(doc.ref)) row.docs.push(doc.ref);
        byKey.set(f.key, row);
      }
    }
    return { fields: [...byKey.values()], docs };
  },
});

/** Fills the typed details into every document in the pack that still has those blanks. */
export const fillAll = mutation({
  args: { email: v.string(), name: v.string(), roleKey: v.optional(v.string()), documentIds: v.array(v.id("documents")), values: v.record(v.string(), v.string()) },
  handler: async (ctx, a) => {
    const viewer = await requireSharer(ctx);
    const email = a.email.trim().toLowerCase();
    const values = Object.fromEntries(Object.entries(a.values).map(([k, val]) => [k, val.trim().slice(0, 500)]).filter(([, val]) => val));
    if (!Object.keys(values).length) throw new Error("Type at least one detail.");
    let changed = 0;
    for (const id of a.documentIds.slice(0, 40)) {
      const doc = await ctx.db.get(id);
      if (!doc) continue;
      const cur = await currentText(ctx, email, a.name, a.roleKey, doc, viewer);
      if (cur.stage === "signed") continue;
      const next = fillFields(cur.text, values);
      if (next === cur.text) continue;
      await apply(ctx, { email, documentId: doc._id }, next, viewer.name, false);
      changed++;
    }
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "starter.details_filled", targetType: "person", targetId: email, detail: `${Object.keys(values).length} details in ${changed} documents` });
    return { changed };
  },
});
