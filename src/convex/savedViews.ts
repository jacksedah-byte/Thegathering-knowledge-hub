/** Saved views for the library: a member's named filter combinations. */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer } from "./access";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const rows = await ctx.db.query("savedViews").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(50);
    return rows.sort((a, b) => a.name.localeCompare(b.name)).map((r) => ({ _id: r._id, name: r.name, filters: r.filters }));
  },
});

export const save = mutation({
  args: { name: v.string(), filters: v.string() },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const name = args.name.trim().slice(0, 60);
    if (!name) throw new Error("Give the view a name.");
    const filters = args.filters.slice(0, 4000);
    const rows = await ctx.db.query("savedViews").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(50);
    const same = rows.find((r) => r.name.toLowerCase() === name.toLowerCase());
    if (same) {
      await ctx.db.patch(same._id, { filters });
      return { id: same._id, updated: true };
    }
    if (rows.length >= 30) throw new Error("You have 30 saved views. Remove one first.");
    const id = await ctx.db.insert("savedViews", { userId: viewer.userId, name, filters, createdAt: Date.now() });
    return { id, updated: false };
  },
});

export const remove = mutation({
  args: { id: v.id("savedViews") },
  handler: async (ctx, { id }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const row = await ctx.db.get(id);
    if (!row || row.userId !== viewer.userId) throw new Error("Saved view not found.");
    await ctx.db.delete(id);
    return { ok: true };
  },
});
