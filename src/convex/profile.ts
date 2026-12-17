/** The signed-in person's profile: details, display choices, notice settings and role duties. */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer } from "./access";
import { roleTasks } from "../lib/role-tasks";

const prefs = v.optional(
  v.object({
    readerSize: v.optional(v.string()),
    focus: v.optional(v.boolean()),
    calendarView: v.optional(v.string()),
    digest: v.optional(v.boolean()),
    compact: v.optional(v.boolean()),
  }),
);

export const me = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const user = await ctx.db.get(viewer.userId);
    if (!user) return null;
    const done = new Set(user.roleTasks ?? []);
    const tasks = roleTasks(viewer.role, viewer.department).map((t) => ({ ...t, done: done.has(t.id) }));
    const created = (await ctx.db.query("documents").take(2000)).filter((d) => d.createdBy === viewer.userId).length;
    const favourites = await ctx.db.query("favourites").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(200);
    const acks = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(500);
    const views = await ctx.db.query("recentViews").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(500);
    return {
      name: user.name ?? "",
      email: user.email ?? "",
      title: user.title ?? "",
      department: user.department ?? "",
      role: viewer.role,
      about: user.about ?? "",
      avatarColor: user.avatarColor ?? "",
      prefs: user.prefs ?? {},
      mutes: viewer.notificationMutes,
      emailMutes: user.emailMutes ?? [],
      tasks,
      onboardingApproved: viewer.onboardingApproved,
      approvedBy: viewer.onboardingApprovedBy ?? "",
      stats: { created, favourites: favourites.length, acknowledged: acks.length, viewed: views.length },
    };
  },
});

export const save = mutation({
  args: {
    name: v.string(),
    title: v.optional(v.string()),
    department: v.optional(v.string()),
    about: v.optional(v.string()),
    avatarColor: v.optional(v.string()),
    prefs,
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const name = a.name.trim().slice(0, 120);
    if (!name) throw new Error("Add your name.");
    await ctx.db.patch(viewer.userId, {
      name,
      title: a.title?.trim().slice(0, 120) || undefined,
      department: a.department?.trim().slice(0, 120) || undefined,
      about: a.about?.trim().slice(0, 600) || undefined,
      avatarColor: /^#[0-9a-fA-F]{6}$/.test(a.avatarColor ?? "") ? a.avatarColor : undefined,
      prefs: a.prefs,
      onboardedAt: Date.now(),
    });
    return { ok: true };
  },
});

/** Tick or untick one duty on the role checklist. */
export const toggleTask = mutation({
  args: { taskId: v.string() },
  handler: async (ctx, { taskId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const user = await ctx.db.get(viewer.userId);
    if (!user) throw new Error("Profile not found.");
    const done = new Set(user.roleTasks ?? []);
    if (done.has(taskId)) done.delete(taskId);
    else done.add(taskId);
    await ctx.db.patch(viewer.userId, { roleTasks: [...done].slice(0, 120) });
    return { done: done.has(taskId) };
  },
});

/** Clear the tick list when a new period starts, or reset a single duty. */
export const resetTasks = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    await ctx.db.patch(viewer.userId, { roleTasks: [] });
  },
});

/** Mute or unmute a kind of notice. */
export const setMute = mutation({
  args: { kind: v.string(), muted: v.boolean() },
  handler: async (ctx, { kind, muted }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const set = new Set(viewer.notificationMutes);
    if (muted) set.add(kind);
    else set.delete(kind);
    await ctx.db.patch(viewer.userId, { notificationMutes: [...set].slice(0, 30) });
    return { muted };
  },
});

/** Turn email versions of a kind of notice on or off. */
export const setEmailMute = mutation({
  args: { kind: v.string(), muted: v.boolean() },
  handler: async (ctx, { kind, muted }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const user = await ctx.db.get(viewer.userId);
    const set = new Set(user?.emailMutes ?? []);
    if (muted) set.add(kind);
    else set.delete(kind);
    await ctx.db.patch(viewer.userId, { emailMutes: [...set].slice(0, 30) });
    return { muted };
  },
});
