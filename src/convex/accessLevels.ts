import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";
import { assertTwoStep } from "./mfa";
import { LEVELS, POLICY_ROLES, defaultPolicy, loadPolicy, type Level } from "./policy";

/** The access matrix for Administration > Access levels. */
export const matrix = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return null;
    const policy = await loadPolicy(ctx);
    const defaults = defaultPolicy();
    const rows = await ctx.db.query("accessPolicy").take(200);
    const lastChange = rows.sort((a, b) => b.updatedAt - a.updatedAt)[0];
    return {
      roles: [...POLICY_ROLES],
      levels: LEVELS,
      policy,
      defaults,
      customised: rows.length > 0,
      lastChange: lastChange ? { by: lastChange.updatedBy, at: lastChange.updatedAt } : null,
    };
  },
});

/** What the signed-in member may do at each level (used to shape the interface). */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    if (viewer.role === "admin") {
      return Object.fromEntries(LEVELS.map((l) => [l, { read: true, edit: true, delete: true }]));
    }
    const role = viewer.role === "user" || viewer.role === "member" ? "collaborator" : viewer.role;
    return viewer.policy[role] ?? null;
  },
});

export const setCell = mutation({
  args: {
    role: v.string(),
    classification: v.string(),
    read: v.boolean(),
    edit: v.boolean(),
    delete: v.boolean(),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") {
      throw new Error("Only a Super Administrator can change access levels.");
    }
    await assertTwoStep(ctx, viewer.userId);
    if (!(POLICY_ROLES as readonly string[]).includes(args.role)) throw new Error("Unknown role.");
    if (!LEVELS.includes(args.classification as Level)) throw new Error("Unknown access level.");
    // Editing or deleting a document always needs read access to it.
    const read = args.read || args.edit || args.delete;
    const cell = { read, edit: read && args.edit, delete: read && args.delete };

    const existing = await ctx.db
      .query("accessPolicy")
      .withIndex("by_role_classification", (q) =>
        q.eq("role", args.role).eq("classification", args.classification),
      )
      .first();
    const row = { ...cell, updatedBy: viewer.name, updatedAt: Date.now() };
    if (existing) await ctx.db.patch(existing._id, row);
    else await ctx.db.insert("accessPolicy", { role: args.role, classification: args.classification, ...row });

    const parts = [cell.read && "read", cell.edit && "edit", cell.delete && "delete"].filter(Boolean);
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "permission.policy_changed",
      targetType: "policy",
      targetId: `${args.role}:${args.classification}`,
      detail: `${args.role} · ${args.classification}: ${parts.length ? parts.join(", ") : "no access"}`,
    });
    return cell;
  },
});

export const resetDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") {
      throw new Error("Only a Super Administrator can change access levels.");
    }
    await assertTwoStep(ctx, viewer.userId);
    const rows = await ctx.db.query("accessPolicy").take(200);
    for (const row of rows) await ctx.db.delete(row._id);
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "permission.policy_reset",
      targetType: "policy",
      detail: "Access levels reset to the defaults.",
    });
    return { ok: true };
  },
});
