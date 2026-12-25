/** Keeps a branded Word file of the current version: regenerated whenever a record is approved or published. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { getViewer, logAudit } from "./access";
import { categoryLabel, folderLabel, folderOf } from "../lib/taxonomy";
import { applyOrgFacts } from "../lib/org-facts";
import { currentFacts } from "./orgSync";
import { currentSignOff } from "./signOff";
import { applySignOff } from "../lib/sign-off";

export const forGen = internalQuery({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const doc = await ctx.db.get(documentId);
    if (!doc || !doc.content?.trim()) return null;
    const so = await currentSignOff(ctx, doc);
    return {
      title: doc.title,
      ref: doc.ref,
      version: doc.version,
      status: doc.status,
      classification: doc.classification,
      owner: doc.owner,
      department: doc.department,
      category: categoryLabel(doc.category, true),
      folder: folderLabel(folderOf({ folder: doc.folder ?? null, category: doc.category, status: doc.status })),
      approvalAuthority: doc.approvalAuthority ?? null,
      effectiveDate: doc.effectiveDate ?? null,
      reviewDate: doc.reviewDate ?? null,
      content: applySignOff(applyOrgFacts(doc.content, doc.ref, await currentFacts(ctx)), so),
      signOff: so
        ? { name: so.name, title: so.title, signature: so.signature ?? null, signedAt: so.signedAt, effectiveAt: so.effectiveAt, preparedBy: doc.owner, reviewers: (doc.approvalChain ?? []).filter((c) => c.status === "approved").map((c) => ({ name: c.name, at: c.at ?? null })) }
        : null,
      previous: doc.currentFile?.storageId ?? null,
    };
  },
});

export const saveGenerated = internalMutation({
  args: { documentId: v.id("documents"), storageId: v.id("_storage"), version: v.string(), previous: v.union(v.id("_storage"), v.null()) },
  handler: async (ctx, a) => {
    const doc = await ctx.db.get(a.documentId);
    if (!doc) return;
    await ctx.db.patch(a.documentId, { currentFile: { storageId: a.storageId, version: a.version, generatedAt: Date.now() } });
    if (a.previous) await ctx.storage.delete(a.previous);
  },
});

/** Administrators can refresh the Word file of any record by hand. */
export const regenerateNow = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) throw new Error("Only administrators can refresh files.");
    const doc = await ctx.db.get(documentId);
    if (!doc) throw new Error("Document not found.");
    await ctx.scheduler.runAfter(0, internal.docGenNode.regenerate, { documentId });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.file_refreshed", targetType: "document", targetId: doc.ref });
    return { ok: true };
  },
});
