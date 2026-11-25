import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";
import { applyOrgFacts, type OrgFacts } from "../lib/org-facts";

/**
 * Reads the website's public organisation facts (thegatheringandco.online/api/organisation)
 * so that documents in the Hub always match it. Runs every 15 minutes and on demand.
 */

const WEBSITE = () => (process.env.WEBSITE_URL || "https://thegatheringandco.online").replace(/\/+$/, "");

function fnv(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

const str = (x: unknown) => (typeof x === "string" ? x : "");
const strOrNull = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim() : null);
const arr = (x: unknown) => (Array.isArray(x) ? (x as Record<string, unknown>[]) : []);

/** Only the expected fields, as plain strings, whatever the website sends. */
function clean(raw: Record<string, unknown>): OrgFacts {
  const o = (raw.organisation ?? {}) as Record<string, unknown>;
  return {
    organisation: {
      name: str(o.name) || "The Gathering & Co.",
      legalName: str(o.legalName) || "The Gathering & Co.",
      tagline: str(o.tagline) || "Good things happen when people come together.",
      hashtag: str(o.hashtag) || "#TheGatheringAndCo",
      website: str(o.website) || "https://thegatheringandco.online",
      email: str(o.email) || "hello@thegatheringandco.online",
      partnershipsEmail: str(o.partnershipsEmail) || "partnerships@thegatheringandco.online",
      phone: strOrNull(o.phone),
      whatsapp: strOrNull(o.whatsapp),
      booking: strOrNull(o.booking),
      address: strOrNull(o.address),
      location: strOrNull(o.location),
      hours: strOrNull(o.hours),
      socials: arr(o.socials).map((s) => ({ label: str(s.label), url: str(s.url) })).filter((s) => s.label && /^https?:\/\//.test(s.url)).slice(0, 20),
    },
    team: arr(raw.team).map((p) => ({ name: str(p.name).slice(0, 120), role: str(p.role).slice(0, 160), group: str(p.group).slice(0, 60) })).filter((p) => p.name).slice(0, 300),
    services: arr(raw.services).map((s) => ({ title: str(s.title).slice(0, 160), summary: str(s.summary).slice(0, 400) })).filter((s) => s.title).slice(0, 60),
    platforms: arr(raw.platforms).map((s) => ({ title: str(s.title).slice(0, 160), summary: str(s.summary).slice(0, 400), state: str(s.state) })).filter((s) => s.title).slice(0, 60),
    experiences: arr(raw.experiences).map((s) => ({ title: str(s.title).slice(0, 160), date: str(s.date) })).filter((s) => s.title).slice(0, 200),
    figures: arr(raw.figures).map((s) => ({ value: str(s.value).slice(0, 20), label: str(s.label).slice(0, 120) })).filter((s) => s.value).slice(0, 12),
  };
}

/** A short, readable list of what changed between two readings. */
function describe(before: OrgFacts | null, after: OrgFacts): string[] {
  if (!before) return ["First reading from the website."];
  const out: string[] = [];
  const o1 = before.organisation, o2 = after.organisation;
  for (const k of ["email", "partnershipsEmail", "phone", "whatsapp", "booking", "address", "location", "hours"] as const) {
    if ((o1[k] ?? "") !== (o2[k] ?? "")) out.push(`${k}: ${o1[k] ?? "—"} → ${o2[k] ?? "—"}`);
  }
  const key = (p: { name: string; role: string; group: string }) => `${p.name}|${p.role}|${p.group}`;
  const was = new Set(before.team.map(key)), now = new Set(after.team.map(key));
  for (const p of after.team) if (!was.has(key(p))) out.push(`Team: ${p.name} — ${p.role || "no role"} (${p.group})`);
  for (const p of before.team) if (!now.has(key(p)) && !after.team.some((q) => q.name === p.name)) out.push(`Team: ${p.name} removed`);
  const titles = (l: { title: string }[]) => l.map((x) => x.title).join(", ");
  if (titles(before.services) !== titles(after.services)) out.push("Services changed");
  if (titles(before.platforms) !== titles(after.platforms)) out.push("Platforms changed");
  if (before.figures.map((f) => f.value + f.label).join() !== after.figures.map((f) => f.value + f.label).join()) out.push("Headline figures changed");
  return out.length ? out : ["Details changed."];
}

export const pull = internalAction({
  args: {},
  handler: async (ctx) => {
    let raw: Record<string, unknown>;
    try {
      const res = await fetch(`${WEBSITE()}/api/organisation`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`The website answered ${res.status}`);
      raw = (await res.json()) as Record<string, unknown>;
      if (!raw || typeof raw !== "object" || !raw.organisation) throw new Error("The website's answer wasn't in the expected shape");
    } catch (e) {
      await ctx.runMutation(internal.orgSync.recordError, { error: e instanceof Error ? e.message.slice(0, 200) : "Couldn't reach the website" });
      return;
    }
    await ctx.runMutation(internal.orgSync.store, { facts: clean(raw) });
  },
});

export const store = internalMutation({
  args: { facts: v.any() },
  handler: async (ctx, { facts }) => {
    const now = Date.now();
    const hash = fnv(JSON.stringify(facts));
    const row = await ctx.db.query("orgFacts").withIndex("by_key", (q) => q.eq("key", "current")).first();
    if (!row) {
      await ctx.db.insert("orgFacts", { key: "current", facts, hash, syncedAt: now, changedAt: now, changes: [{ at: now, summary: "First reading from the website." }] });
      return;
    }
    if (row.hash === hash) {
      await ctx.db.patch(row._id, { syncedAt: now, lastError: undefined });
      return;
    }
    const summary = describe(row.facts as OrgFacts, facts as OrgFacts);
    // Refresh the branded Word file of every document whose wording just changed.
    const docs = await ctx.db.query("documents").take(3000);
    let refreshed = 0;
    for (const d of docs) {
      if (!d.currentFile || !d.content || d.status === "archived") continue;
      if (applyOrgFacts(d.content, d.ref, row.facts as OrgFacts) === applyOrgFacts(d.content, d.ref, facts as OrgFacts)) continue;
      await ctx.scheduler.runAfter(refreshed * 2000, internal.docGenNode.regenerate, { documentId: d._id });
      refreshed++;
    }
    if (refreshed) summary.push(`${refreshed} Word ${refreshed === 1 ? "file" : "files"} refreshed`);
    await ctx.db.patch(row._id, { facts, hash, syncedAt: now, changedAt: now, lastError: undefined, changes: [...summary.map((s) => ({ at: now, summary: s })), ...row.changes].slice(0, 100) });
    await logAudit(ctx, { actor: "Website sync", action: "org.synced", targetType: "organisation", targetId: "website", detail: summary.join("; ").slice(0, 500) });
    await ctx.db.insert("notifications", {
      title: "Documents updated from the website",
      body: `The website changed, so documents now show the new details: ${summary.slice(0, 4).join("; ")}${summary.length > 4 ? "…" : ""}`,
      kind: "reminder",
      link: "/admin?tab=website",
      audienceRole: "admin",
      readBy: [],
      createdAt: now,
    });
  },
});

export const recordError = internalMutation({
  args: { error: v.string() },
  handler: async (ctx, { error }) => {
    const row = await ctx.db.query("orgFacts").withIndex("by_key", (q) => q.eq("key", "current")).first();
    if (row) await ctx.db.patch(row._id, { lastError: error, lastErrorAt: Date.now() });
  },
});

/** The current facts. Public: everything here is already on the public website, and shared documents need it. */
export const facts = query({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db.query("orgFacts").withIndex("by_key", (q) => q.eq("key", "current")).first();
    return (row?.facts as OrgFacts | undefined) ?? null;
  },
});

/** Sync status for Administration. */
export const status = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) return null;
    const row = await ctx.db.query("orgFacts").withIndex("by_key", (q) => q.eq("key", "current")).first();
    return row ? { facts: row.facts as OrgFacts, syncedAt: row.syncedAt, changedAt: row.changedAt, lastError: row.lastError ?? null, lastErrorAt: row.lastErrorAt ?? null, changes: row.changes.slice(0, 30), website: WEBSITE() } : { facts: null, syncedAt: null, changedAt: null, lastError: null, lastErrorAt: null, changes: [], website: WEBSITE() };
  },
});

export const syncNow = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) throw new Error("Only administrators can sync from the website.");
    await ctx.scheduler.runAfter(0, internal.orgSync.pull, {});
  },
});

/** For server code that renders documents: the current facts, or null before the first sync. */
export async function currentFacts(ctx: { db: import("./_generated/server").QueryCtx["db"] }) {
  const row = await ctx.db.query("orgFacts").withIndex("by_key", (q) => q.eq("key", "current")).first();
  return (row?.facts as OrgFacts | undefined) ?? null;
}
