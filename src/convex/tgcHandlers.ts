/**
 * What the Knowledge Hub does with messages from GatherOS and the website, and how it answers
 * their questions. Messages are signed and checked in tgc.ts before they reach here.
 */
import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import { logAudit } from "./access";
import { allHubItems, calViewerOf } from "./calendar";
import { siteUrl } from "./emails";
import { forScope, sameDept, type CalViewer } from "../lib/calendar";
import { needsSignature } from "../lib/stages";
import { ROLE_PACK_BY_KEY } from "../lib/role-packs";

const DAY = 86_400_000;
const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
const emailOf = (x: unknown) => str(x).toLowerCase();

/** A task the systems add themselves, on the leadership calendar and in notifications. */
async function task(ctx: MutationCtx, t: { title: string; notes: string; due: number; department?: string; assignees?: string[]; kind: string; link: string; audience?: "leadership" | "founder" }) {
  await ctx.db.insert("calendarEntries", { title: t.title.slice(0, 200), notes: t.notes.slice(0, 2000), start: t.due, allDay: true, ownerEmail: "", ownerName: "GatherOS", audience: t.audience ?? "leadership", department: t.department, assigneeEmails: t.assignees ?? [], kind: t.kind, createdAt: Date.now() });
  await ctx.db.insert("notifications", { title: t.title.slice(0, 140), body: t.notes.slice(0, 400), kind: "reminder", link: t.link, audienceRole: "ceo", readBy: [], createdAt: Date.now() });
}

export const handle = internalMutation({
  args: { from: v.string(), type: v.string(), payload: v.any() },
  handler: async (ctx, { from, type, payload }) => {
    const p = (payload ?? {}) as Record<string, unknown>;
    const now = Date.now();
    switch (type) {
      /** The website saved a change to its team, services, platforms, figures or contact details: read it shortly. */
      case "org.updated": {
        const row = await ctx.db.query("orgFacts").withIndex("by_key", (q) => q.eq("key", "current")).first();
        if (row?.queuedAt && now - row.queuedAt < 60_000) return; // one reading for a burst of saves
        if (row) await ctx.db.patch(row._id, { queuedAt: now });
        // A short wait lets the website's own page cache refresh first.
        await ctx.scheduler.runAfter(45_000, internal.orgSync.pull, {});
        return;
      }
      /** GatherOS owns people, roles and departments. */
      case "person.upserted": {
        const email = emailOf(p.email);
        if (!email) return;
        const row = await ctx.db.query("osPeople").withIndex("by_email", (q) => q.eq("email", email)).first();
        const data = { email, name: str(p.name) || email, roleTitle: str(p.roleTitle) || undefined, department: str(p.department) || undefined, status: str(p.status) || "active", tier: str(p.tier) || undefined, updatedAt: now };
        if (row) await ctx.db.patch(row._id, data);
        else await ctx.db.insert("osPeople", data);
        const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
        if (user && (data.department || data.roleTitle)) await ctx.db.patch(user._id, { ...(data.department ? { department: data.department } : {}), ...(data.roleTitle ? { title: data.roleTitle } : {}) });
        return;
      }
      /** Someone has left in GatherOS: close their Hub access and prepare the leaving documents. */
      case "person.left": {
        const email = emailOf(p.email);
        if (!email) return;
        const name = str(p.name) || email;
        const row = await ctx.db.query("osPeople").withIndex("by_email", (q) => q.eq("email", email)).first();
        if (row) await ctx.db.patch(row._id, { status: "left", updatedAt: now });
        const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
        if (user && !["admin", "ceo"].includes(String(user.role))) await ctx.db.patch(user._id, { accessRevoked: true, engagementEnd: new Date(now).toISOString().slice(0, 10) });
        let links = 0;
        for (const l of await ctx.db.query("shareLinks").take(5000)) {
          if (l.recipientEmail?.toLowerCase() === email && !l.revoked && l.expiresAt > now) {
            await ctx.db.patch(l._id, { revoked: true });
            links++;
          }
        }
        const pending = await ctx.db.query("signatureSigners").withIndex("by_email", (q) => q.eq("email", email)).collect();
        for (const s of pending.filter((x) => x.status === "pending")) {
          const req = await ctx.db.get(s.requestId);
          if (req?.status === "pending") await ctx.db.patch(req._id, { status: "cancelled", completedAt: now, closedReason: `${name} has left (GatherOS)` });
        }
        const site = await ctx.db.query("orgFacts").withIndex("by_key", (q) => q.eq("key", "current")).first();
        const listed = ((site?.facts as { team?: { name: string; role: string }[] } | undefined)?.team ?? []).find((t) => t.name.trim().toLowerCase() === name.trim().toLowerCase());
        if (listed) {
          await task(ctx, { title: `Take ${listed.name} off the website's team page`, notes: `${listed.name} (${listed.role || "no role"}) has left in GatherOS but is still on the website's team page. Remove or update them in the website CMS (Team). Documents in the Hub follow the website a minute after you save.`, due: now + DAY, department: "Communications", kind: "Website", link: "/admin?tab=website" });
        }
        await task(ctx, { title: `Offboard ${name}: end-of-appointment letter and reference`, notes: `${name} has left in GatherOS. Hub access closed and ${links} shared link(s) withdrawn. Send the End of Appointment Letter and Handover Checklist (TGC-PPL-015) and the Letter of Service and Reference (TGC-PPL-016) from the library.`, due: now + DAY, department: str(p.department) || "People", kind: "Offboarding", link: "/library" });
        await logAudit(ctx, { actor: "GatherOS", action: "person.left", targetType: "person", targetId: email, detail: `Access closed; ${links} link(s) withdrawn` });
        return;
      }
      /** An applicant is accepted in GatherOS: the NDA goes out next, with their role. */
      case "person.accepted": {
        const email = emailOf(p.email);
        if (!email) return;
        await task(ctx, { title: `Send the NDA to ${str(p.name) || email}`, notes: `Accepted in GatherOS as ${str(p.roleTitle) || "a new team member"}. Send the Confidentiality, Non-Disclosure and Information Protection Agreement (TGC-PACK-005) for signature to ${email}, choosing their role in "Signing as". Once signed, their starter pack appears under Signatures › New starters.`, due: now + DAY, department: "People", kind: "Onboarding", link: "/library" });
        return;
      }
      /** A deal is won in GatherOS: the agreement needs preparing and sending for signature. */
      case "deal.won": {
        const client = str(p.client) || str(p.title) || "the client";
        await task(ctx, { title: `Send the agreement to ${client}`, notes: `Won in GatherOS${p.value ? ` (${str(p.currency)} ${p.value})` : ""}. Send the Event Management Agreement (TGC-CON-007) or a Statement of Work (TGC-CON-012) for signature${p.contactEmail ? ` to ${str(p.contactName)} <${emailOf(p.contactEmail)}>` : ""}. ${str(p.url)}`, due: now + 2 * DAY, department: "Partnerships", kind: "Agreement", link: "/library" });
        return;
      }
      /** A project is created in GatherOS: it gets its folder in the Hub. */
      case "project.created": {
        const name = str(p.name);
        if (!name) return;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "project";
        const exists = await ctx.db.query("projects").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
        if (!exists) {
          await ctx.db.insert("projects", {
            name: name.slice(0, 160),
            slug,
            programmeType: str(p.type) || "Event",
            lifecycle: "Planning",
            year: p.start ? new Date(Number(p.start)).getFullYear().toString() : undefined,
            description: str(p.description) || `Created from GatherOS. ${str(p.url)}`,
            lead: str(p.lead) || "To be confirmed",
            partners: [],
            archiveChecklist: ["Concept and planning records", "Risk assessment (TGC-EVT-010)", "Run sheet (TGC-EVT-011)", "Event Personnel Briefing Pack (TGC-EVT-007)", "Finance and procurement records", "Post-event report", "Lessons learned"].map((label) => ({ label, complete: false })),
            demo: false,
            updatedAt: now,
          });
        }
        await task(ctx, { title: `Project set-up: ${name}`, notes: `New in GatherOS. Prepare the risk assessment, run sheet and briefing pack in its Hub project folder. ${str(p.url)}`, due: now + 3 * DAY, department: "Operations", kind: "Project", link: "/projects" });
        return;
      }
      /** A new supplier in GatherOS: due diligence and the supplier agreement. */
      case "supplier.created": {
        const name = str(p.name) || "a new supplier";
        await task(ctx, { title: `Supplier checks: ${name}`, notes: `Added in GatherOS. Complete the Partnership and Sponsor Due Diligence Checklist (TGC-PAR-004) and send the Supplier and Vendor Agreement (TGC-CON-010)${p.contactEmail ? ` to ${emailOf(p.contactEmail)}` : ""}. ${str(p.url)}`, due: now + 3 * DAY, department: "Operations", kind: "Supplier", link: "/library" });
        return;
      }
      default:
        // Unknown types are recorded in the inbox and ignored, so newer systems never break older ones.
        void from;
        return;
    }
  },
});

/** Questions from the other systems. */
export const answer = internalQuery({
  args: { from: v.string(), type: v.string(), payload: v.any() },
  handler: async (ctx, { type, payload }) => {
    const p = (payload ?? {}) as Record<string, unknown>;
    if (type === "calendar") {
      const viewer = p.viewer as CalViewer;
      if (!viewer?.email) return [];
      const users = await ctx.db.query("users").take(1000);
      const local = users.find((u) => (u.email ?? "").toLowerCase() === viewer.email.toLowerCase() && u.role && !u.accessRevoked);
      const rank = (t: string) => (t === "founder" ? 2 : t === "leadership" ? 1 : 0);
      const lc = local ? calViewerOf({ email: local.email, role: String(local.role), department: local.department }) : null;
      const me: CalViewer = lc ? { email: lc.email, tier: rank(lc.tier) < rank(viewer.tier) ? lc.tier : viewer.tier, departments: [...new Set([...lc.departments, ...(viewer.departments ?? [])])] } : viewer;
      const from = Number(p.from), to = Number(p.to);
      if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
      const scope = (p.scope ?? { kind: "me" }) as { kind: string; email?: string; name?: string };
      const deps = (p.departmentsByEmail ?? {}) as Record<string, string[]>;
      if (scope.kind === "person" && me.tier === "member" && scope.email?.toLowerCase() !== me.email) return [];
      if ((scope.kind === "all" || scope.kind === "department") && me.tier === "member") return [];
      const s = scope.kind === "person" && scope.email ? { kind: "person" as const, email: scope.email.toLowerCase(), departments: deps[scope.email.toLowerCase()] ?? [] } : scope.kind === "department" && scope.name ? { kind: "department" as const, name: scope.name } : scope.kind === "all" ? { kind: "all" as const } : { kind: "me" as const };
      const items = await allHubItems(ctx, from, Math.min(to, from + 120 * DAY));
      return forScope(items, me, s).map((i) => ({ ...i, editable: false }));
    }
    if (type === "department.documents") {
      // For GatherOS department pages: the Hub documents that belong to a department, and who still owes acknowledgements.
      const department = str(p.department);
      const emails = ((p.emails as string[]) ?? []).map((e) => e.toLowerCase());
      const base = siteUrl();
      const docs = (await ctx.db.query("documents").take(3000)).filter((d) => d.status !== "archived" && d.classification !== "restricted" && (sameDept(d.department, department) || (d.requiresAck && d.status === "published")));
      const users = (await ctx.db.query("users").take(1000)).filter((u) => u.email && emails.includes(u.email.toLowerCase()));
      const out = [];
      for (const d of docs.slice(0, 300)) {
        let outstanding: string[] = [];
        if (d.requiresAck && d.status === "published") {
          for (const u of users) {
            const ack = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
            if (!ack.some((a) => a.documentId === d._id && a.version === d.version)) outstanding.push(u.email!.toLowerCase());
          }
        }
        if (!sameDept(d.department, department) && outstanding.length === 0) continue;
        outstanding = outstanding.slice(0, 50);
        out.push({ ref: d.ref, title: d.title, status: d.status, version: d.version, category: d.category, requiresAck: Boolean(d.requiresAck), needsSignature: needsSignature(d), reviewDate: d.reviewDate ?? null, outstanding, url: `${base}/documents/${d._id}` });
      }
      return out;
    }
    if (type === "roles") return Object.values(ROLE_PACK_BY_KEY).map((r) => ({ key: r.key, label: r.label, group: r.group }));
    return null;
  },
});
