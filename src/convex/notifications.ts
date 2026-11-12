import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer } from "./access";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    const all = await ctx.db
      .query("notifications")
      .withIndex("by_created")
      .order("desc")
      .take(60);
    return all
      .filter(
        (n) =>
          !viewer.notificationMutes.includes(n.kind) &&
          (!n.audienceRole ||
            n.audienceRole === viewer.role ||
            viewer.role === "admin"),
      )
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((n) => ({
        _id: n._id,
        title: n.title,
        body: n.body,
        kind: n.kind,
        link: n.link ?? null,
        createdAt: n.createdAt,
        read: n.readBy.includes(viewer.userId),
      }));
  },
});

export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return 0;
    const all = await ctx.db
      .query("notifications")
      .withIndex("by_created")
      .order("desc")
      .take(60);
    return all.filter(
      (n) =>
        !viewer.notificationMutes.includes(n.kind) &&
        (!n.audienceRole ||
          n.audienceRole === viewer.role ||
          viewer.role === "admin") &&
        !n.readBy.includes(viewer.userId),
    ).length;
  },
});

export const markRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not signed in.");
    const notification = await ctx.db.get(args.notificationId);
    if (!notification) return { ok: false };
    if (!notification.readBy.includes(userId)) {
      await ctx.db.patch(args.notificationId, {
        readBy: [...notification.readBy, userId],
      });
    }
    return { ok: true };
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not signed in.");
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const all = await ctx.db.query("notifications").take(60);
    for (const n of all) {
      const visible =
        viewer.role !== "partner" &&
        !viewer.notificationMutes.includes(n.kind) &&
        (!n.audienceRole ||
          n.audienceRole === viewer.role ||
          viewer.role === "admin");
      if (visible && !n.readBy.includes(viewer.userId)) {
        await ctx.db.patch(n._id, {
          readBy: [...n.readBy, viewer.userId],
        });
      }
    }
    return { ok: true };
  },
});
