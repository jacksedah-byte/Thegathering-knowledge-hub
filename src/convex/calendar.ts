/**
 * The shared calendar, Knowledge Hub side: what each person is expected to do and when, from the
 * Hub's own records, plus entries people add themselves. GatherOS asks for these over the
 * connection (tgcHandlers.answer "calendar") and the Hub asks GatherOS for its items in turn.
 */
import { v } from "convex/values";
import { action, httpAction, internalQuery, mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";
import { getViewer } from "./access";
import { siteUrl } from "./emails";
import { DAY, forScope, mayViewPerson, type Audience, type CalItem, type CalScope, type CalViewer, type Tier } from "../lib/calendar";
import { REGISTERS } from "../lib/registers";
import { buildCalendar } from "../lib/ics";

const FOUNDER_ROLES = ["admin", "ceo"];
const LEADERSHIP_ROLES = ["ops", "lead", "manager", "finance", "comms", "partnerships"];
/** The department a leadership role looks after, when the person has no department set. */
const ROLE_DEPARTMENT: Record<string, string> = { ops: "Operations", finance: "Finance", comms: "Communications", partnerships: "Partnerships" };

export function tierOf(role: string): Tier {
  return FOUNDER_ROLES.includes(role) ? "founder" : LEADERSHIP_ROLES.includes(role) ? "leadership" : "member";
}

export function calViewerOf(user: { email?: string; role?: string; department?: string }): CalViewer {
  const role = String(user.role ?? "");
  const departments = [user.department, ROLE_DEPARTMENT[role]].filter((d): d is string => Boolean(d && d.trim()));
  return { email: (user.email ?? "").toLowerCase(), tier: tierOf(role), departments };
}

const audience = v.union(v.literal("private"), v.literal("founder"), v.literal("leadership"), v.literal("department"), v.literal("everyone"));
const scopeArg = v.optional(v.object({ kind: v.string(), email: v.optional(v.string()), name: v.optional(v.string()) }));

function dateOf(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || !value) return null;
  const t = Date.parse(value.length === 10 ? `${value}T09:00:00+03:00` : value);
  return Number.isFinite(t) ? t : null;
}

/** Every Hub item in the range, before anyone's visibility is applied. */
export async function hubItems(ctx: QueryCtx, from: number, to: number): Promise<CalItem[]> {
  const base = siteUrl();
  const items: CalItem[] = [];
  const now = Date.now();
  const inRange = (t: number | null) => t !== null && t >= from && t <= to;
  // Overdue things show on today until they are done.
  const place = (due: number) => (due < now && now >= from && now <= to ? { start: now, overdue: true } : inRange(due) ? { start: due, overdue: false } : null);

  // 1. Entries people added.
  for (const e of await ctx.db.query("calendarEntries").withIndex("by_start", (q) => q.gte("start", from - 7 * DAY).lte("start", to)).collect()) {
    if ((e.end ?? e.start) < from) continue;
    items.push({ id: `entry:${e._id}`, source: "hub", kind: e.kind || "Entry", title: e.title, start: e.start, end: e.end ?? null, allDay: e.allDay, href: `${base}/calendar?entry=${e._id}`, ownerEmail: e.ownerEmail, ownerName: e.ownerName, assignees: e.assigneeEmails, department: e.department ?? null, audience: e.audience, detail: e.notes ?? null, done: e.done ?? false, editable: true });
  }

  // 2. Documents waiting for someone's signature (due a week after sending).
  const pending = await ctx.db.query("signatureRequests").withIndex("by_status", (q) => q.eq("status", "pending")).take(500);
  for (const req of pending) {
    const at = place(req.createdAt + 7 * DAY);
    if (!at) continue;
    const signers = await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", req._id)).collect();
    for (const s of signers.filter((x) => x.status === "pending")) {
      items.push({ id: `sign:${s._id}`, source: "hub", kind: "To sign", title: `Sign: ${req.documentTitle}`, ...at, allDay: true, href: `${base}/signatures/${req._id}`, ownerEmail: s.email, ownerName: s.name, assignees: [], department: null, audience: "leadership", detail: `${req.documentRef} · sent by ${req.createdBy}`, priority: at.overdue ? "high" : "normal" });
    }
  }

  // 3. Documents due for review, and documents waiting for approval.
  const docs = await ctx.db.query("documents").take(3000);
  for (const d of docs) {
    if (d.status === "archived") continue;
    const review = place(dateOf(d.reviewDate) ?? NaN);
    if (review && Number.isFinite(review.start)) items.push({ id: `review:${d._id}`, source: "hub", kind: "Review", title: `Review due: ${d.title}`, ...review, allDay: true, href: `${base}/documents/${d._id}`, ownerEmail: null, assignees: [], department: d.department, audience: "department", detail: `${d.ref} · owner: ${d.owner}` });
    if (d.status === "submitted" || d.status === "under_review") {
      const at = place((d.lastModifiedAt ?? now) + 5 * DAY);
      if (at) items.push({ id: `approve:${d._id}`, source: "hub", kind: "Approval", title: `Approve: ${d.title}`, ...at, allDay: true, href: `${base}/documents/${d._id}`, ownerEmail: null, assignees: [], department: d.department, audience: "leadership", detail: `${d.ref} · ${d.approvalAuthority ?? "approval needed"}` });
    }
  }

  // 4. Policies people still need to acknowledge (two weeks from publication).
  const policies = docs.filter((d) => d.requiresAck && d.status === "published");
  if (policies.length) {
    const users = (await ctx.db.query("users").take(1000)).filter((u) => u.role && !u.accessRevoked && u.email && !["partner"].includes(String(u.role)));
    for (const u of users) {
      const acks = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
      for (const p of policies) {
        if (acks.some((a) => a.documentId === p._id && a.version === p.version)) continue;
        const at = place((p.publishedAt ?? p.lastModifiedAt ?? now) + 14 * DAY);
        if (at) items.push({ id: `ack:${u._id}:${p._id}`, source: "hub", kind: "Acknowledge", title: `Read and acknowledge: ${p.title}`, ...at, allDay: true, href: `${base}/documents/${p._id}`, ownerEmail: u.email!, ownerName: u.name ?? null, assignees: [], department: u.department ?? null, audience: "leadership", detail: p.ref });
      }
    }
  }

  // 5. Register dates: renewals, risk and decision reviews, data requests, complaints.
  const registerDates: { key: string; field: string; kind: string; label: (d: Record<string, unknown>) => string; department: string; high?: boolean }[] = [
    { key: "renewals", field: "dueDate", kind: "Renewal", label: (d) => `Renewal due: ${d.item ?? d.name ?? d.title ?? "item"}`, department: "Finance", high: true },
    { key: "risks", field: "reviewDate", kind: "Risk review", label: (d) => `Risk review: ${d.risk ?? d.ref ?? "risk"}`, department: "Executive" },
    { key: "decisions", field: "reviewDate", kind: "Decision review", label: (d) => `Review decision: ${String(d.decision ?? d.ref ?? "").slice(0, 80)}`, department: "Executive" },
    { key: "dataRequests", field: "respondBy", kind: "Data request", label: (d) => `Respond to data request${d.requester ? `: ${d.requester}` : ""}`, department: "Executive", high: true },
    { key: "complaints", field: "dueDate", kind: "Complaint", label: (d) => `Complaint response due${d.complainant ? `: ${d.complainant}` : ""}`, department: "Executive", high: true },
  ];
  for (const r of registerDates) {
    const def = REGISTERS.find((x) => x.key === r.key);
    for (const e of await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", r.key)).take(1000)) {
      const data = e.data as Record<string, unknown>;
      if (def?.statusKey && def.closedStatuses?.includes(String(data[def.statusKey] ?? ""))) continue;
      const at = place(dateOf(data[r.field]) ?? NaN);
      if (!at || !Number.isFinite(at.start)) continue;
      items.push({ id: `reg:${e._id}:${r.field}`, source: "hub", kind: r.kind, title: r.label(data), ...at, allDay: true, href: `${base}/registers?register=${r.key}`, ownerEmail: null, ownerName: typeof data.owner === "string" ? data.owner : null, assignees: [], department: r.department, audience: "leadership", priority: r.high ? "high" : "normal", detail: def?.label ?? null });
    }
  }

  // 6. People whose engagement ends.
  for (const u of await ctx.db.query("users").take(1000)) {
    const end = dateOf(u.engagementEnd);
    if (!u.email || u.accessRevoked || !inRange(end)) continue;
    items.push({ id: `end:${u._id}`, source: "hub", kind: "Leaving", title: `Engagement ends: ${u.name ?? u.email}`, start: end!, allDay: true, href: `${base}/admin`, ownerEmail: u.email, ownerName: u.name ?? null, assignees: [], department: u.department ?? null, audience: "leadership", detail: "Send the end-of-appointment letter and handover checklist." });
  }
  return items;
}

/** New starters still waiting for their pack (two days after the NDA). */
async function starterItems(ctx: QueryCtx, from: number, to: number): Promise<CalItem[]> {
  const base = siteUrl();
  const now = Date.now();
  const out: CalItem[] = [];
  const ndas = (await ctx.db.query("signatureRequests").order("desc").take(1000)).filter((r) => r.documentRef === "TGC-PACK-005");
  const seen = new Set<string>();
  for (const req of ndas) {
    for (const s of await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", req._id)).collect()) {
      if (s.status !== "signed" || !s.signedAt || seen.has(s.email)) continue;
      seen.add(s.email);
      const sent = await ctx.db.query("starterPacks").withIndex("by_email", (q) => q.eq("email", s.email)).first();
      if (sent) continue;
      const due = s.signedAt + 2 * DAY;
      const start = due < now ? now : due;
      if (start < from || start > to) continue;
      out.push({ id: `starter:${s._id}`, source: "hub", kind: "Onboarding", title: `Send starter pack: ${s.signedName || s.name}`, start, allDay: true, href: `${base}/signatures?tab=starters`, ownerEmail: null, assignees: [], department: "People", audience: "leadership", overdue: due < now, detail: `NDA signed; role: ${s.capacity ?? "not set"}` });
    }
  }
  return out;
}

export async function allHubItems(ctx: QueryCtx, from: number, to: number) {
  return [...(await hubItems(ctx, from, to)), ...(await starterItems(ctx, from, to))];
}

function toScope(scope: { kind: string; email?: string; name?: string } | undefined, people: Map<string, CalViewer>): CalScope {
  if (scope?.kind === "person" && scope.email) return { kind: "person", email: scope.email.toLowerCase(), departments: people.get(scope.email.toLowerCase())?.departments ?? [] };
  if (scope?.kind === "department" && scope.name) return { kind: "department", name: scope.name };
  if (scope?.kind === "all") return { kind: "all" };
  return { kind: "me" };
}

async function peopleMap(ctx: QueryCtx) {
  const map = new Map<string, CalViewer & { name: string; role: string; department: string }>();
  for (const u of await ctx.db.query("users").take(1000)) {
    if (!u.email || !u.role || u.accessRevoked) continue;
    const cv = calViewerOf({ email: u.email, role: String(u.role), department: u.department });
    map.set(cv.email, { ...cv, name: u.name ?? u.email, role: String(u.role), department: u.department ?? "" });
  }
  // People known to GatherOS but without a Hub account still have departments.
  for (const p of await ctx.db.query("osPeople").take(2000)) {
    const e = p.email.toLowerCase();
    if (map.has(e) || p.status === "left") continue;
    map.set(e, { email: e, tier: (p.tier as Tier) || "member", departments: p.department ? [p.department] : [], name: p.name, role: p.roleTitle ?? "", department: p.department ?? "" });
  }
  return map;
}

/** A short list for the dashboard: what is next, what is late, how busy each day is. */
export const upcoming = query({
  args: { days: v.optional(v.number()) },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const days = Math.min(Math.max(a.days ?? 14, 7), 42);
    const me = calViewerOf(viewer);
    const now = Date.now();
    const from = now - 60 * DAY;
    const to = now + days * DAY;
    const all = await allHubItems(ctx, from, to);
    const mine = forScope(all, me, { kind: "me" });
    const upcoming = mine.filter((i) => i.start >= now && !i.done).slice(0, 8);
    const late = mine.filter((i) => i.overdue && !i.done);
    const perDay: { day: string; count: number }[] = [];
    for (let d = 0; d < days; d++) {
      const start = new Date(now + d * DAY);
      start.setHours(0, 0, 0, 0);
      const key = start.toISOString().slice(0, 10);
      const count = mine.filter((i) => new Date(i.start).toISOString().slice(0, 10) === key && !i.done).length;
      perDay.push({ day: key, count });
    }
    return {
      items: upcoming.map((i) => ({ id: i.id, title: i.title, kind: i.kind, start: i.start, allDay: i.allDay, href: i.href, overdue: Boolean(i.overdue), priority: i.priority ?? "normal", source: i.source })),
      late: late.slice(0, 6).map((i) => ({ id: i.id, title: i.title, kind: i.kind, href: i.href })),
      lateCount: late.length,
      perDay,
      total: mine.length,
    };
  },
});

/** The viewer's calendar items from the Hub for a range and scope. */
export const items = query({
  args: { from: v.number(), to: v.number(), scope: scopeArg },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const me = calViewerOf(viewer);
    const people = await peopleMap(ctx);
    const scope = toScope(a.scope, people);
    if (scope.kind === "person" && !mayViewPerson(me, scope.email)) return [];
    if ((scope.kind === "all" || scope.kind === "department") && me.tier === "member") return [];
    const all = await allHubItems(ctx, a.from, Math.min(a.to, a.from + 120 * DAY));
    return forScope(all, me, scope).map((i) => ({ ...i, href: i.href.replace(siteUrl(), "") || i.href, editable: Boolean(i.editable && (i.ownerEmail ?? "").toLowerCase() === me.email) }));
  },
});

/** Whose calendars the viewer may open, and the departments they can filter by. */
export const directory = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const me = calViewerOf(viewer);
    const people = await peopleMap(ctx);
    const list = me.tier === "member" ? [] : [...people.values()].map((p) => ({ email: p.email, name: p.name, role: p.role, department: p.department, tier: p.tier }));
    const departments = [...new Set([...people.values()].flatMap((p) => p.departments))].sort();
    return { me: { ...me, name: viewer.name }, people: list.sort((a, b) => a.name.localeCompare(b.name)), departments: me.tier === "member" ? me.departments : departments };
  },
});

export const viewerFor = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const u = await ctx.db.get(userId);
    if (!u || !u.role || u.accessRevoked) return null;
    const people = await peopleMap(ctx);
    return { viewer: calViewerOf({ email: u.email, role: String(u.role), department: u.department }), people: Object.fromEntries([...people.entries()].map(([k, p]) => [k, p.departments])) };
  },
});

/** GatherOS's items for the same view, asked over the connection. */
export const remote = action({
  args: { from: v.number(), to: v.number(), scope: scopeArg },
  handler: async (ctx, a): Promise<CalItem[] | null> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const me = await ctx.runQuery(internal.calendar.viewerFor, { userId: userId as Id<"users"> });
    if (!me) return null;
    const answer = (await ctx.runAction(internal.tgc.ask, { to: "os", type: "calendar", payload: { viewer: me.viewer, scope: a.scope ?? { kind: "me" }, from: a.from, to: Math.min(a.to, a.from + 120 * DAY), departmentsByEmail: me.people } })) as CalItem[] | null;
    return Array.isArray(answer) ? answer : null;
  },
});

/** Adds an entry to the viewer's calendar (a meeting, deadline or reminder) with who may see it. */
export const create = mutation({
  args: { title: v.string(), notes: v.optional(v.string()), start: v.number(), end: v.optional(v.number()), allDay: v.boolean(), audience, department: v.optional(v.string()), assigneeEmails: v.optional(v.array(v.string())), kind: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in to add to the calendar.");
    const title = a.title.trim();
    if (!title) throw new Error("Give the entry a title.");
    const me = calViewerOf(viewer);
    // Only the founder and leadership assign work to other people.
    const assignees = me.tier === "member" ? [] : (a.assigneeEmails ?? []).map((e) => e.trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)).slice(0, 30);
    const entryId = await ctx.db.insert("calendarEntries", { title: title.slice(0, 200), notes: a.notes?.trim().slice(0, 2000) || undefined, start: a.start, end: a.end && a.end > a.start ? a.end : undefined, allDay: a.allDay, ownerId: viewer.userId, ownerEmail: me.email, ownerName: viewer.name, audience: a.audience as Audience, department: a.department?.trim() || viewer.department || undefined, assigneeEmails: assignees, kind: a.kind?.trim().slice(0, 40) || undefined, createdAt: Date.now() });

    // Tell each person assigned to the item, so it reaches their bell and device alerts.
    const targets = new Set(assignees.filter((email) => email !== me.email));
    if (targets.size > 0) {
      const now = Date.now();
      for (const u of await ctx.db.query("users").take(1000)) {
        if (!u.email || u.accessRevoked) continue;
        if (!targets.has(u.email.toLowerCase())) continue;
        if ((u.notificationMutes ?? []).includes("calendar")) continue;
        await ctx.db.insert("notifications", {
          title: `New calendar item: ${title}`.slice(0, 120),
          body: a.notes?.trim().slice(0, 240) || `${viewer.name} added this to your calendar.`,
          kind: "calendar",
          link: `/calendar?entry=${entryId}`,
          audienceUser: u._id,
          readBy: [],
          createdAt: now,
        });
      }
    }
    return entryId;
  },
});

async function ownEntry(ctx: Parameters<typeof getViewer>[0], id: Id<"calendarEntries">): Promise<Doc<"calendarEntries">> {
  const viewer = await getViewer(ctx);
  const entry = await ctx.db.get(id);
  if (!viewer || !entry) throw new Error("Entry not found.");
  const assigned = entry.assigneeEmails.includes(viewer.email.toLowerCase());
  if (entry.ownerId !== viewer.userId && !FOUNDER_ROLES.includes(viewer.role) && !assigned) throw new Error("Only the person who added it can change this entry.");
  return entry;
}

export const update = mutation({
  args: { id: v.id("calendarEntries"), title: v.optional(v.string()), notes: v.optional(v.string()), start: v.optional(v.number()), end: v.optional(v.number()), allDay: v.optional(v.boolean()), audience: v.optional(audience), done: v.optional(v.boolean()) },
  handler: async (ctx, { id, ...patch }) => {
    const entry = await ownEntry(ctx, id);
    const clean = Object.fromEntries(Object.entries(patch).filter(([, x]) => x !== undefined));
    await ctx.db.patch(entry._id, clean);
  },
});

export const remove = mutation({
  args: { id: v.id("calendarEntries") },
  handler: async (ctx, { id }) => {
    const entry = await ownEntry(ctx, id);
    await ctx.db.delete(entry._id);
  },
});

/** For GatherOS: Hub items for a person or view, with the asker's visibility applied. */
export const forRemote = internalQuery({
  args: { viewer: v.any(), scope: v.any(), from: v.number(), to: v.number() },
  handler: async (ctx, a) => {
    const viewer = a.viewer as CalViewer;
    if (!viewer?.email || !["founder", "leadership", "member"].includes(viewer.tier)) return [];
    const people = await peopleMap(ctx);
    // Use the Hub's own view of the person when we know them; it can only narrow what they see.
    const local = people.get(viewer.email.toLowerCase());
    const me: CalViewer = local ? { email: viewer.email.toLowerCase(), tier: rank(local.tier) < rank(viewer.tier) ? local.tier : viewer.tier, departments: [...new Set([...local.departments, ...(viewer.departments ?? [])])] } : viewer;
    const scope = toScope(a.scope, people);
    if (scope.kind === "person" && !mayViewPerson(me, scope.email)) return [];
    if ((scope.kind === "all" || scope.kind === "department") && me.tier === "member") return [];
    const all = await allHubItems(ctx, a.from, Math.min(a.to, a.from + 120 * DAY));
    return forScope(all, me, scope).map((i) => ({ ...i, editable: false }));
  },
});

const rank = (t: Tier) => (t === "founder" ? 2 : t === "leadership" ? 1 : 0);

/* ---------------- daily digest ---------------- */

/** Everyone who should get a morning summary, with their calendar view. */
export const digestRecipients = internalQuery({
  args: {},
  handler: async (ctx) => {
    const out = [];
    for (const u of await ctx.db.query("users").take(1000)) {
      if (!u.email || !u.role || u.accessRevoked || String(u.role) === "partner") continue;
      if ((u.notificationMutes ?? []).includes("digest")) continue;
      if ((u.emailMutes ?? []).includes("digest")) continue;
      if (u.prefs?.digest === false) continue;
      out.push({ name: u.name ?? u.email, viewer: calViewerOf({ email: u.email, role: String(u.role), department: u.department }) });
    }
    return out;
  },
});

export const digestItems = internalQuery({
  args: { viewer: v.any(), from: v.number(), to: v.number() },
  handler: async (ctx, a) => {
    const all = await allHubItems(ctx, a.from, a.to);
    return forScope(all, a.viewer as CalViewer, { kind: "me" });
  },
});

/* ---------------- calendar subscription link ---------------- */

function newFeedToken() {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

function feedUrl(token: string) {
  return `${(process.env.CONVEX_SITE_URL || "").replace(/\/+$/, "")}/calendar.ics?token=${token}`;
}

/** The viewer's private calendar link, if they have made one. */
export const feed = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const row = await ctx.db.query("calendarFeeds").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    return row ? { url: feedUrl(row.token), createdAt: row.createdAt } : null;
  },
});

/** Makes, or returns, the viewer's private calendar link. */
export const createFeed = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in to create a calendar link.");
    const existing = await ctx.db.query("calendarFeeds").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    if (existing) return { url: feedUrl(existing.token), createdAt: existing.createdAt };
    const createdAt = Date.now();
    const token = newFeedToken();
    await ctx.db.insert("calendarFeeds", { userId: viewer.userId, email: viewer.email, token, createdAt });
    return { url: feedUrl(token), createdAt };
  },
});

/** Turns the viewer's link off. Any calendar app that uses it stops updating. */
export const removeFeed = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in to change your calendar link.");
    const row = await ctx.db.query("calendarFeeds").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    if (row) await ctx.db.delete(row._id);
  },
});

/** The items behind a calendar link, as that person may see them. */
export const feedForToken = internalQuery({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const row = await ctx.db.query("calendarFeeds").withIndex("by_token", (q) => q.eq("token", token)).first();
    if (!row) return null;
    const user = await ctx.db.get(row.userId);
    if (!user || !user.role || user.accessRevoked) return null;
    const me = calViewerOf({ email: user.email, role: String(user.role), department: user.department });
    const now = Date.now();
    const all = await allHubItems(ctx, now - 30 * DAY, now + 365 * DAY);
    const items = forScope(all, me, { kind: "me" });
    return {
      items: items.map((i) => ({
        uid: i.id,
        title: i.title,
        description: [i.kind, i.detail].filter(Boolean).join(" · "),
        start: i.start,
        end: i.end ?? null,
        allDay: i.allDay,
        url: i.busy ? "" : i.href,
      })),
    };
  },
});

/** GET /calendar.ics?token=... : the file a calendar app reads again and again. */
export const feedHttp = httpAction(async (ctx, request) => {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!/^[a-f0-9]{48}$/.test(token)) return new Response("Not found", { status: 404 });
  const data = await ctx.runQuery(internal.calendar.feedForToken, { token });
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(buildCalendar(data.items), {
    status: 200,
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="the-gathering-hub.ics"', "Cache-Control": "private, max-age=300" },
  });
});
