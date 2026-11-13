import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";
import { REGISTERS, canEditRegister, canReadRegister, registerDef } from "../lib/registers";

/** Which registers this person can open, with entry counts. */
export const available = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const out = [];
    for (const r of REGISTERS) {
      if (!canReadRegister(viewer.role, r.key)) continue;
      const rows = await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", r.key)).take(1000);
      out.push({ key: r.key, count: rows.length, canEdit: canEditRegister(viewer.role, r.key) });
    }
    return out;
  },
});

export const list = query({
  args: { register: v.string() },
  handler: async (ctx, { register }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canReadRegister(viewer.role, register)) return null;
    const rows = await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", register)).take(1000);
    const projects = new Map<string, string>();
    const out = [];
    for (const r of rows) {
      let projectName: string | null = null;
      if (r.projectId) {
        if (!projects.has(r.projectId)) projects.set(r.projectId, (await ctx.db.get(r.projectId))?.name ?? "Project");
        projectName = projects.get(r.projectId) ?? null;
      }
      const docs = [];
      for (const ref of r.documentRefs ?? []) {
        const d = await ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", ref)).first();
        docs.push({ ref, id: d?._id ?? null, title: d?.title ?? null });
      }
      out.push({ _id: r._id, data: r.data as Record<string, unknown>, projectId: r.projectId ?? null, projectName, gatherosUrl: r.gatherosUrl ?? null, docs, updatedAt: r.updatedAt, updatedBy: r.updatedBy ?? r.createdBy });
    }
    return { canEdit: canEditRegister(viewer.role, register), rows: out.sort((a, b) => b.updatedAt - a.updatedAt) };
  },
});

function clean(register: string, data: Record<string, unknown>) {
  const def = registerDef(register);
  if (!def) throw new Error("Unknown register.");
  const out: Record<string, string | number> = {};
  for (const f of def.fields) {
    const raw = data[f.key];
    if (raw === undefined || raw === null || raw === "") {
      if (f.required) throw new Error(`${f.label} is required.`);
      continue;
    }
    if (f.type === "number" || f.type === "money") {
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error(`${f.label} must be a number.`);
      out[f.key] = n;
    } else {
      const s = String(raw).slice(0, 4000);
      if (f.type === "select" && f.options && !f.options.includes(s)) throw new Error(`Choose a valid ${f.label.toLowerCase()}.`);
      out[f.key] = s;
    }
  }
  if (register === "risks") {
    for (const k of ["likelihood", "impact"]) {
      const n = Number(out[k]);
      if (!(n >= 1 && n <= 5)) throw new Error("Likelihood and impact are scored 1 to 5.");
    }
  }
  return out;
}

export const upsert = mutation({
  args: {
    register: v.string(),
    id: v.optional(v.id("registerEntries")),
    data: v.any(),
    projectId: v.optional(v.union(v.id("projects"), v.null())),
    gatherosUrl: v.optional(v.string()),
    documentRefs: v.optional(v.array(v.string())),
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canEditRegister(viewer.role, a.register)) throw new Error("You can't edit this register.");
    const data = clean(a.register, (a.data ?? {}) as Record<string, unknown>);
    const url = (a.gatherosUrl ?? "").trim();
    if (url && !/^https?:\/\//.test(url)) throw new Error("The GatherOS link must start with https://");
    const refs = [...new Set((a.documentRefs ?? []).map((r) => r.trim().toUpperCase()).filter(Boolean))].slice(0, 20);
    const now = Date.now();
    const fields = { data, projectId: a.projectId ?? undefined, gatherosUrl: url || undefined, documentRefs: refs, updatedAt: now, updatedBy: viewer.name };
    let id = a.id;
    if (id) {
      const row = await ctx.db.get(id);
      if (!row || row.register !== a.register) throw new Error("Entry not found.");
      await ctx.db.patch(id, fields);
    } else {
      id = await ctx.db.insert("registerEntries", { register: a.register, ...fields, createdBy: viewer.name, createdById: viewer.userId, createdAt: now });
    }
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: a.id ? "register.updated" : "register.added", targetType: "register", targetId: a.register, detail: String(data.ref ?? data.risk ?? data.item ?? data.organisation ?? data.description ?? data.summary ?? "") });
    return id;
  },
});

export const remove = mutation({
  args: { id: v.id("registerEntries") },
  handler: async (ctx, { id }) => {
    const viewer = await getViewer(ctx);
    const row = await ctx.db.get(id);
    if (!viewer || !row || !canEditRegister(viewer.role, row.register)) throw new Error("You can't edit this register.");
    await ctx.db.delete(id);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "register.removed", targetType: "register", targetId: row.register });
    return { ok: true };
  },
});
