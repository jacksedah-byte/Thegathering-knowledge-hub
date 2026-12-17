/** Multi-step approvals: an ordered list of approvers for a document, set by a reviewer. */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { canReadDocument, canReview, getViewer, logAudit } from "./access";

const REVIEWER_ROLES = ["admin", "ceo", "ops", "lead"];

/** Members who can be asked to approve, for the approver picker. */
export const reviewers = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canReview(viewer.role)) return [];
    const users = await ctx.db.query("users").take(1000);
    return users
      .filter((u) => u.role && !u.accessRevoked && REVIEWER_ROLES.includes(String(u.role)))
      .map((u) => ({ _id: u._id, name: u.name || u.email || "Member", role: String(u.role) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
});

/** The approval steps of one document, for the record page. */
export const chain = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const doc = await ctx.db.get(documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) return [];
    return (doc.approvalChain ?? []).map((c) => ({
      userId: c.userId as string,
      name: c.name,
      status: c.status,
      at: c.at ?? null,
      note: c.note ?? "",
      mine: c.userId === viewer.userId,
    }));
  },
});

/** Set (or clear) the approval steps for a document. Empty list = single-step approval as before. */
export const setChain = mutation({
  args: { documentId: v.id("documents"), userIds: v.array(v.id("users")) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canReview(viewer.role)) throw new Error("Your role does not permit approval decisions.");
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) throw new Error("Document not found.");
    const ids = [...new Set(args.userIds)];
    if (ids.length > 8) throw new Error("Use up to 8 approval steps.");
    const chain: { userId: typeof ids[number]; name: string; status: "pending" | "approved" | "changes_requested"; at?: number; note?: string }[] = [];
    for (const id of ids) {
      const u = await ctx.db.get(id);
      if (!u || !u.role || u.accessRevoked) throw new Error("Choose an active member.");
      if (!REVIEWER_ROLES.includes(String(u.role))) throw new Error(`${u.name || u.email || "That member"} cannot make approval decisions.`);
      chain.push({ userId: id, name: u.name || u.email || "Member", status: "pending" });
    }
    await ctx.db.patch(args.documentId, { approvalChain: chain.length ? chain : undefined });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "approval.chain_set",
      targetType: "document",
      targetId: doc.ref,
      detail: chain.length ? `Approval steps: ${chain.map((c) => c.name).join(" → ")}` : "Single-step approval",
    });
    return { ok: true };
  },
});
