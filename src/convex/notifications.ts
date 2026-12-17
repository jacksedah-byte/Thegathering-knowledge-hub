import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getViewer } from "./access";

/** A notice aimed at one person is shown to that person only. */
function seenBy(
  notification: { audienceUser?: unknown },
  viewer: { userId: unknown },
) {
  return !notification.audienceUser || notification.audienceUser === viewer.userId;
}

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
      .filter((n) => seenBy(n, viewer))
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
        seenBy(n, viewer) &&
        !viewer.notificationMutes.includes(n.kind) &&
        (!n.audienceRole ||
          n.audienceRole === viewer.role ||
          viewer.role === "admin") &&
        !n.readBy.includes(viewer.userId),
    ).length;
  },
});

/* ---------------- push alerts for installed devices ---------------- */

/** The public key the browser needs to create a push subscription (null when alerts are off). */
export const pushConfig = query({
  args: {},
  handler: async () => ({ key: process.env.VAPID_PUBLIC_KEY ?? null }),
});

/** Save this device for the signed-in member. One row per device address. */
export const saveSubscription = mutation({
  args: {
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
    ua: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const same = await ctx.db
      .query("pushSubscriptions")
      .withIndex("by_endpoint", (q) => q.eq("endpoint", args.endpoint))
      .first();
    if (same) {
      await ctx.db.patch(same._id, {
        userId: viewer.userId,
        p256dh: args.p256dh,
        auth: args.auth,
        ua: args.ua,
        createdAt: Date.now(),
      });
      return { ok: true };
    }
    await ctx.db.insert("pushSubscriptions", {
      userId: viewer.userId,
      endpoint: args.endpoint,
      p256dh: args.p256dh,
      auth: args.auth,
      ua: args.ua,
      createdAt: Date.now(),
    });
    return { ok: true };
  },
});

/** Stop alerts on this device (for example after sign-out on a shared computer). */
export const removeSubscription = mutation({
  args: { endpoint: v.string() },
  handler: async (ctx, args) => {
    const same = await ctx.db
      .query("pushSubscriptions")
      .withIndex("by_endpoint", (q) => q.eq("endpoint", args.endpoint))
      .first();
    if (same) await ctx.db.delete(same._id);
    return { ok: true };
  },
});

/** Remove a device the push service says is gone. */
export const dropSubscription = internalMutation({
  args: { id: v.id("pushSubscriptions") },
  handler: async (ctx, { id }) => {
    if (await ctx.db.get(id)) await ctx.db.delete(id);
  },
});

/**
 * New notices since the last push run, with the devices that should get each one.
 * The first run only sets the watermark, so old notices are never sent as alerts.
 */
export const pushPending = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const key = "push:watermark";
    const mark = await ctx.db
      .query("reminderLog")
      .withIndex("by_key", (q) => q.eq("key", key))
      .first();
    if (!mark) {
      await ctx.db.insert("reminderLog", { key, at: now - 60_000 });
      return { items: [], at: now };
    }
    const fresh = await ctx.db
      .query("notifications")
      .withIndex("by_created", (q) => q.gt("createdAt", mark.at))
      .order("asc")
      .take(25);
    if (fresh.length === 0) return { items: [], at: mark.at };

    const users = await ctx.db.query("users").collect();
    const items: {
      id: string;
      title: string;
      body: string;
      link: string;
      targets: { id: string; endpoint: string; p256dh: string; auth: string }[];
    }[] = [];

    for (const n of fresh) {
      const wanted = users.filter((u) => {
        if (!u.role || u.role === "partner" || u.accessRevoked) return false;
        if (n.audienceUser && u._id !== n.audienceUser) return false;
        const mutes = u.notificationMutes ?? [];
        if (mutes.includes(n.kind)) return false;
        if (n.audienceRole && n.audienceRole !== u.role && u.role !== "admin") return false;
        return true;
      });
      const targets: { id: string; endpoint: string; p256dh: string; auth: string }[] = [];
      for (const u of wanted) {
        const subs = await ctx.db
          .query("pushSubscriptions")
          .withIndex("by_user", (q) => q.eq("userId", u._id))
          .collect();
        for (const s of subs) {
          targets.push({ id: s._id, endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
        }
      }
      if (targets.length > 0) {
        items.push({
          id: n._id,
          title: n.title.slice(0, 120),
          body: n.body.slice(0, 240),
          link: n.link ?? "/",
          targets,
        });
      }
    }
    await ctx.db.patch(mark._id, { at: fresh[fresh.length - 1].createdAt });
    return { items, at: fresh[fresh.length - 1].createdAt };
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
        seenBy(n, viewer) &&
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
