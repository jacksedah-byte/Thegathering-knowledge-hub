import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { canReadDocument, getViewer, isPrivileged, logAudit } from "./access";

const FOLDERS = ["Read first", "Policies", "Sign and return", "Templates"] as const;

/** The information pack, grouped by folder, with the viewer's own progress. */
export const pack = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const docs = (await ctx.db.query("documents").withIndex("by_category", (q) => q.eq("category", "onboarding")).collect())
      .filter((d) => d.status !== "archived" && canReadDocument(viewer, d, viewer.policy))
      .sort((a, b) => a.ref.localeCompare(b.ref));
    const progress = await ctx.db.query("onboardingProgress").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).collect();
    const acks = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).collect();
    const items = docs.map((d) => {
      const acknowledged = acks.some((a) => a.documentId === d._id && a.version === d.version);
      const done = progress.some((p) => p.ref === d.ref);
      return {
        _id: d._id,
        ref: d.ref,
        title: d.title,
        description: d.description,
        folder: d.subcategory ?? "Read first",
        status: d.status,
        version: d.version,
        requiresAck: d.requiresAck,
        files: d.files ?? [],
        acknowledged,
        done: done || acknowledged,
      };
    });
    return {
      folders: FOLDERS.map((name) => ({ name, items: items.filter((i) => i.folder === name) })),
      total: items.length,
      completed: items.filter((i) => i.done).length,
      canSeeTeam: isPrivileged(viewer.role) || ["ops", "lead", "manager"].includes(viewer.role),
    };
  },
});

/** Mark a pack document as read or returned (or undo it). Policies are completed by acknowledging them. */
export const setDone = mutation({
  args: { ref: v.string(), done: v.boolean() },
  handler: async (ctx, { ref, done }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Please sign in.");
    const existing = await ctx.db.query("onboardingProgress").withIndex("by_user_ref", (q) => q.eq("userId", viewer.userId).eq("ref", ref)).first();
    if (done && !existing) {
      await ctx.db.insert("onboardingProgress", { userId: viewer.userId, ref, completedAt: Date.now() });
      await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "onboarding.completed", targetType: "document", targetId: ref });
    }
    if (!done && existing) await ctx.db.delete(existing._id);
  },
});

/** Onboarding progress across the team, for leadership and leads. */
export const team = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !(isPrivileged(viewer.role) || ["ops", "lead", "manager"].includes(viewer.role))) return null;
    const docs = await ctx.db.query("documents").withIndex("by_category", (q) => q.eq("category", "onboarding")).collect();
    const live = docs.filter((d) => d.status !== "archived");
    const users = (await ctx.db.query("users").take(300)).filter((u) => !u.isAnonymous && !u.accessRevoked);
    const rows = [];
    for (const u of users) {
      const progress = await ctx.db.query("onboardingProgress").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
      const acks = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
      const relevant = live.filter((d) => canReadDocument({ role: (u.role as string | undefined) ?? "collaborator", userId: u._id, department: u.department }, d, viewer.policy));
      const done = relevant.filter((d) => progress.some((p) => p.ref === d.ref) || acks.some((a) => a.documentId === d._id && a.version === d.version));
      const policies = relevant.filter((d) => d.requiresAck);
      rows.push({
        userId: u._id,
        name: u.name ?? u.email ?? "Member",
        role: (u.role as string | undefined) ?? "collaborator",
        total: relevant.length,
        completed: done.length,
        policiesAcknowledged: policies.filter((d) => acks.some((a) => a.documentId === d._id && a.version === d.version)).length,
        policies: policies.length,
      });
    }
    return rows.sort((a, b) => a.completed / Math.max(1, a.total) - b.completed / Math.max(1, b.total));
  },
});
