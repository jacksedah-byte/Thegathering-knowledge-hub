import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { getViewer, isPrivileged, logAudit, sameDepartment } from "./access";

/** The managed list, or (until one is set up) the names already written on members' profiles. */
export async function departmentNames(ctx: QueryCtx | MutationCtx): Promise<{ names: string[]; managed: boolean }> {
  const rows = await ctx.db.query("departments").withIndex("by_order").collect();
  if (rows.length) return { names: rows.map((r) => r.name), managed: true };
  const users = await ctx.db.query("users").take(500);
  const seen = new Map<string, string>();
  for (const u of users) if (u.department?.trim()) seen.set(u.department.trim().toLowerCase(), u.department.trim());
  return { names: Array.from(seen.values()).sort((a, b) => a.localeCompare(b)), managed: false };
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const rows = await ctx.db.query("departments").withIndex("by_order").collect();
    const users = await ctx.db.query("users").take(500);
    const unmanaged = new Map<string, string>();
    for (const u of users) {
      const d = u.department?.trim();
      if (d && !rows.some((r) => sameDepartment(r.name, d))) unmanaged.set(d.toLowerCase(), d);
    }
    return {
      canManage: isPrivileged(viewer.role),
      departments: rows.map((r) => ({ _id: r._id, name: r.name, description: r.description ?? "", members: users.filter((u) => sameDepartment(u.department, r.name)).length })),
      /** Names typed on profiles that are not in the list yet, e.g. "Ops" when the list has "Operations". */
      unmanaged: Array.from(unmanaged.values()),
    };
  },
});

async function requireManager(ctx: MutationCtx) {
  const viewer = await getViewer(ctx);
  if (!viewer || !isPrivileged(viewer.role)) throw new Error("Only a Super Administrator or CEO can manage departments.");
  return viewer;
}

function cleanName(name: string) {
  const n = name.replace(/\s+/g, " ").trim().slice(0, 80);
  if (n.length < 2) throw new Error("Give the department a name.");
  return n;
}

export const add = mutation({
  args: { name: v.string(), description: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewer = await requireManager(ctx);
    const name = cleanName(args.name);
    const rows = await ctx.db.query("departments").collect();
    if (rows.some((r) => sameDepartment(r.name, name))) throw new Error(`${name} is already in the list.`);
    await ctx.db.insert("departments", { name, description: args.description?.trim() || undefined, order: rows.length + 1, createdAt: Date.now() });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "department.added", targetType: "department", targetId: name, detail: name });
  },
});

/** Rename a department everywhere it is used: the list, members' profiles, invitations and shared records. */
async function renameEverywhere(ctx: MutationCtx, from: string, to: string) {
  for (const u of await ctx.db.query("users").take(1000)) if (sameDepartment(u.department, from)) await ctx.db.patch(u._id, { department: to });
  for (const i of await ctx.db.query("invitations").take(1000)) if (sameDepartment(i.department, from)) await ctx.db.patch(i._id, { department: to });
  for (const d of await ctx.db.query("documents").take(4000)) {
    const list = d.accessDepartments ?? [];
    if (list.some((x) => sameDepartment(x, from))) {
      const next = Array.from(new Map([...list.filter((x) => !sameDepartment(x, from)), to].map((x) => [x.toLowerCase(), x])).values());
      await ctx.db.patch(d._id, { accessDepartments: next });
    }
  }
}

export const rename = mutation({
  args: { id: v.id("departments"), name: v.string(), description: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewer = await requireManager(ctx);
    const row = await ctx.db.get(args.id);
    if (!row) throw new Error("Department not found.");
    const name = cleanName(args.name);
    const others = (await ctx.db.query("departments").collect()).filter((r) => r._id !== args.id);
    if (others.some((r) => sameDepartment(r.name, name))) throw new Error(`${name} is already in the list.`);
    if (name !== row.name) await renameEverywhere(ctx, row.name, name);
    await ctx.db.patch(args.id, { name, description: args.description?.trim() || undefined });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "department.renamed", targetType: "department", targetId: name, detail: `${row.name} → ${name}` });
  },
});

/** Fold a name typed on profiles (such as "Ops") into a department in the list (such as "Operations"). */
export const merge = mutation({
  args: { from: v.string(), into: v.id("departments") },
  handler: async (ctx, args) => {
    const viewer = await requireManager(ctx);
    const target = await ctx.db.get(args.into);
    if (!target) throw new Error("Department not found.");
    await renameEverywhere(ctx, args.from, target.name);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "department.merged", targetType: "department", targetId: target.name, detail: `${args.from} → ${target.name}` });
  },
});

export const remove = mutation({
  args: { id: v.id("departments") },
  handler: async (ctx, args) => {
    const viewer = await requireManager(ctx);
    const row = await ctx.db.get(args.id);
    if (!row) return;
    const members = (await ctx.db.query("users").take(1000)).filter((u) => sameDepartment(u.department, row.name)).length;
    if (members > 0) throw new Error(`${members} ${members === 1 ? "member is" : "members are"} still in ${row.name}. Move them first.`);
    await ctx.db.delete(args.id);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "department.removed", targetType: "department", targetId: row.name, detail: row.name });
  },
});

export const move = mutation({
  args: { id: v.id("departments"), direction: v.union(v.literal(-1), v.literal(1)) },
  handler: async (ctx, args) => {
    await requireManager(ctx);
    const rows = await ctx.db.query("departments").withIndex("by_order").collect();
    const i = rows.findIndex((r) => r._id === args.id);
    const j = i + args.direction;
    if (i < 0 || j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    for (let k = 0; k < rows.length; k++) if (rows[k].order !== k + 1) await ctx.db.patch(rows[k]._id, { order: k + 1 });
  },
});
