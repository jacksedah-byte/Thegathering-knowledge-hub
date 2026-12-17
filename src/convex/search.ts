/** One search across every record the signed-in member may read: documents, contracts, registers, projects, people and guides. */
import { v } from "convex/values";
import { query } from "./_generated/server";
import { canReadDocument, getViewer } from "./access";
import { canReadRegister, REGISTERS } from "../lib/registers";

const CONTRACT_ROLES = ["admin", "ceo", "ops", "lead", "manager", "partnerships"];
const PEOPLE_ROLES = ["admin", "ceo", "ops", "lead", "manager", "partnerships"];

function hit(term: string, values: (string | undefined | null)[]) {
  return values.join(" ").toLowerCase().includes(term);
}

export const all = query({
  args: { q: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    const empty = { documents: [], contracts: [], registers: [], projects: [], people: [], guides: [] };
    if (!viewer || viewer.role === "partner") return empty;
    const term = args.q.trim().toLowerCase();
    if (term.length < 2) return empty;
    const max = Math.min(Math.max(args.limit ?? 5, 1), 10);

    // Documents the viewer may read (policies are documents too).
    const docs = await ctx.db.query("documents").take(2000);
    const documents = docs
      .filter((d) => canReadDocument(viewer, d, viewer.policy))
      .filter((d) => hit(term, [d.title, d.ref, d.description, d.owner, d.department, (d.tags ?? []).join(" "), d.fileText]))
      .slice(0, max)
      .map((d) => ({
        _id: d._id,
        ref: d.ref,
        title: d.title,
        category: d.category,
        status: d.status,
        owner: d.owner,
        isPolicy: d.category === "policies",
      }));

    const contracts = CONTRACT_ROLES.includes(viewer.role)
      ? (await ctx.db.query("contracts").collect())
          .filter((c) => hit(term, [c.title, c.ref, c.counterparty, c.type, c.notes, c.projectName]))
          .slice(0, max)
          .map((c) => ({ _id: c._id, ref: c.ref, title: c.title, counterparty: c.counterparty, expiryDate: c.expiryDate ?? null }))
      : [];

    const registerRows: { _id: string; register: string; registerLabel: string; label: string; detail: string }[] = [];
    for (const def of REGISTERS) {
      if (!canReadRegister(viewer.role, def.key)) continue;
      const rows = await ctx.db
        .query("registerEntries")
        .withIndex("by_register", (q) => q.eq("register", def.key))
        .take(500);
      for (const r of rows) {
        const data = (r.data ?? {}) as Record<string, unknown>;
        const values = Object.values(data).map((x) => (x == null ? "" : String(x)));
        if (!values.join(" ").toLowerCase().includes(term)) continue;
        const label = String(data.ref ?? data.risk ?? data.item ?? data.name ?? data.title ?? data.requester ?? "Entry");
        const detail = values.filter((v) => v && v !== label).slice(0, 2).join(" · ");
        registerRows.push({ _id: r._id, register: def.key, registerLabel: def.label, label, detail });
        if (registerRows.length >= max) break;
      }
      if (registerRows.length >= max) break;
    }

    const projects = (await ctx.db.query("projects").collect())
      .filter((p) => hit(term, [p.name, p.description, p.lead, p.location, p.year, (p.partners ?? []).join(" ")]))
      .slice(0, max)
      .map((p) => ({ _id: p._id, title: p.name, detail: `${p.programmeType} · ${p.lifecycle}${p.year ? ` · ${p.year}` : ""}` }));

    const people = PEOPLE_ROLES.includes(viewer.role)
      ? (await ctx.db.query("users").take(1000))
          .filter((u) => u.role && !u.accessRevoked && u.role !== "partner")
          .filter((u) => hit(term, [u.name, u.email, u.title, u.department, String(u.role)]))
          .slice(0, max)
          .map((u) => ({ _id: u._id, name: u.name ?? u.email ?? "Member", email: u.email ?? "", title: u.title ?? "", department: u.department ?? "" }))
      : [];

    const guides = (await ctx.db.query("knowledgeArticles").collect())
      .filter((a) => hit(term, [a.title, a.summary, a.body, a.section]))
      .sort((a, b) => a.order - b.order)
      .slice(0, max)
      .map((a) => ({ _id: a._id, title: a.title, slug: a.slug, section: a.section, summary: a.summary }));

    return { documents, contracts, registers: registerRows, projects, people, guides };
  },
});
