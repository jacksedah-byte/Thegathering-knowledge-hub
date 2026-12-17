/**
 * Live progress board: how each member and the team are doing on reviewing,
 * approving, signing and acknowledging documents. One query serves every role:
 * leaders see the whole team, members see their own progress with the team totals.
 */
import { query } from "./_generated/server";
import { canReadDocument, getViewer, isPrivileged } from "./access";
import { activityLabel, roleLabel } from "../lib/taxonomy";

const DAY = 86_400_000;
const WEEK = 7 * DAY;
const WEEKS = 8;
const TEAM_VIEWERS = ["admin", "ceo", "ops", "lead", "manager", "finance", "comms", "partnerships"];

export const pulse = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return null;
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    const monthAgo = now - 30 * DAY;
    const weekAgo = now - 7 * DAY;

    // ---- people ----
    const allUsers = (await ctx.db.query("users").take(1000)).filter(
      (u) => u.role && u.email && !u.isAnonymous && !u.accessRevoked && u.role !== "partner",
    );
    const teamViewer = TEAM_VIEWERS.includes(viewer.role);
    const fullFeed = ["admin", "ceo"].includes(viewer.role) || isPrivileged(viewer.role);
    const rowsFor = teamViewer ? allUsers : allUsers.filter((u) => u._id === viewer.userId);

    // ---- documents ----
    const docs = (await ctx.db.query("documents").take(3000)).filter((d) => d.status !== "superseded");
    const liveDocs = docs.filter((d) => d.status !== "archived");
    const published = liveDocs.filter((d) => d.status === "published" || d.status === "approved").length;
    const inReview = liveDocs.filter((d) => d.status === "submitted" || d.status === "under_review").length;
    const overdueReview = liveDocs.filter((d) => d.reviewDate && d.reviewDate < today).length;
    const ackDocs = liveDocs.filter((d) => d.requiresAck && (d.status === "published" || d.status === "approved"));
    const onboardingDocs = docs.filter((d) => d.category === "onboarding" && d.status !== "archived");

    // ---- approvals (document reviews) ----
    const approvals = await ctx.db.query("approvals").take(2500);
    const approvalByUser = new Map<string, { total: number; recent: number; approved: number; changes: number; lastAt: number }>();
    const approvalByEmail = new Map<string, { total: number; recent: number; approved: number; changes: number; lastAt: number }>();
    for (const a of approvals) {
      const bump = (key: string, map: typeof approvalByUser) => {
        if (!key) return;
        const cur = map.get(key) ?? { total: 0, recent: 0, approved: 0, changes: 0, lastAt: 0 };
        cur.total += 1;
        if (a.createdAt >= monthAgo) cur.recent += 1;
        if (a.decision === "approved") cur.approved += 1;
        else cur.changes += 1;
        cur.lastAt = Math.max(cur.lastAt, a.createdAt);
        map.set(key, cur);
      };
      if (a.reviewerId) bump(String(a.reviewerId), approvalByUser);
      bump(a.reviewer.trim().toLowerCase(), approvalByEmail);
    }

    // ---- acknowledgements ----
    const acks = await ctx.db.query("acknowledgements").take(4000);
    const acksByUser = new Map<string, { documentId: string; version: string; at: number }[]>();
    for (const a of acks) {
      const list = acksByUser.get(String(a.userId)) ?? [];
      list.push({ documentId: String(a.documentId), version: a.version, at: a.acknowledgedAt });
      acksByUser.set(String(a.userId), list);
    }

    // ---- signatures ----
    const signers = await ctx.db.query("signatureSigners").take(2000);
    const signByEmail = new Map<string, { signed: number; pending: number; lastAt: number }>();
    for (const s of signers) {
      if (s.status === "declined") continue;
      const key = s.email.trim().toLowerCase();
      const cur = signByEmail.get(key) ?? { signed: 0, pending: 0, lastAt: 0 };
      if (s.status === "signed") {
        cur.signed += 1;
        cur.lastAt = Math.max(cur.lastAt, s.signedAt ?? 0);
      } else cur.pending += 1;
      signByEmail.set(key, cur);
    }

    // ---- onboarding progress ----
    const progress = await ctx.db.query("onboardingProgress").take(4000);
    const doneRefsByUser = new Map<string, Set<string>>();
    for (const p of progress) {
      const set = doneRefsByUser.get(String(p.userId)) ?? new Set<string>();
      set.add(p.ref);
      doneRefsByUser.set(String(p.userId), set);
    }

    // ---- audit trail: per-member activity, last active and weekly buckets ----
    const logs = await ctx.db.query("auditLogs").withIndex("by_created").order("desc").take(1500);
    type Activity = { at: number; actor: string; actorId?: string; action: string; targetType: string; targetId?: string; detail?: string };
    const activityByUser = new Map<string, { weekly: number[]; lastAt: number }>();
    const activityByEmail = new Map<string, { weekly: number[]; lastAt: number }>();
    const touch = (key: string, at: number, map: typeof activityByUser) => {
      if (!key) return;
      const cur = map.get(key) ?? { weekly: Array.from({ length: WEEKS }, () => 0), lastAt: 0 };
      const age = now - at;
      if (age >= 0 && age < WEEKS * WEEK) {
        const idx = WEEKS - 1 - Math.floor(age / WEEK);
        if (idx >= 0 && idx < WEEKS) cur.weekly[idx] += 1;
      }
      cur.lastAt = Math.max(cur.lastAt, at);
      map.set(key, cur);
    };
    for (const l of logs) {
      const at = l._creationTime ?? l.createdAt;
      if (l.actorId) touch(String(l.actorId), at, activityByUser);
      touch((l.actor ?? "").trim().toLowerCase(), at, activityByEmail);
    }

    // ---- build one row per member ----
    const weekLabels = Array.from({ length: WEEKS }, (_, i) => {
      const d = new Date(now - (WEEKS - 1 - i) * WEEK);
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    });

    const rows = rowsFor.map((u) => {
      const id = String(u._id);
      const email = (u.email ?? "").trim().toLowerCase();
      const role = String(u.role);
      const myAcks = acksByUser.get(id) ?? [];
      const ackedSet = new Set(myAcks.map((a) => `${a.documentId}:${a.version}`));
      const acksDone = ackDocs.filter((d) => ackedSet.has(`${d._id}:${d.version}`)).length;
      const acksRequired = ackDocs.filter((d) => canReadDocument({ role, userId: u._id, department: u.department }, d, viewer.policy)).length;
      const acksMine = Math.min(acksDone, acksRequired || acksDone);
      const doneRefs = doneRefsByUser.get(id) ?? new Set<string>();
      const onboardingTotal = onboardingDocs.length;
      const onboardingDone = onboardingDocs.filter(
        (d) => doneRefs.has(d.ref) || myAcks.some((a) => a.documentId === String(d._id) && a.version === d.version),
      ).length;
      const sig = signByEmail.get(email) ?? { signed: 0, pending: 0, lastAt: 0 };
      const apr = approvalByUser.get(id) ?? approvalByEmail.get(email) ?? { total: 0, recent: 0, approved: 0, changes: 0, lastAt: 0 };
      const act = activityByUser.get(id) ?? activityByEmail.get(email) ?? { weekly: Array.from({ length: WEEKS }, () => 0), lastAt: 0 };

      const parts: number[] = [];
      if (onboardingTotal > 0) parts.push(onboardingDone / onboardingTotal);
      if (acksRequired > 0) parts.push(acksMine / acksRequired);
      if (sig.signed + sig.pending > 0) parts.push(sig.signed / (sig.signed + sig.pending));
      const percent = parts.length ? Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100) : 100;
      const status = percent < 50 || sig.pending > 0 ? "attention" : percent >= 80 ? "on_track" : "in_progress";
      const pendingForAck = Math.max(0, acksRequired - acksMine);
      const lastActive = Math.max(act.lastAt, apr.lastAt, sig.lastAt, u.onboardingSubmittedAt ?? 0, u.onboardingApprovedAt ?? 0);

      return {
        id,
        name: u.name ?? u.email ?? "Member",
        email: u.email ?? "",
        role,
        roleLabel: roleLabel(role),
        title: u.title ?? "",
        department: u.department ?? "",
        onboardingDone,
        onboardingTotal,
        acksDone: acksMine,
        acksRequired,
        pendingForAck,
        signedCount: sig.signed,
        signaturesPending: sig.pending,
        reviewsDone: apr.total,
        reviews30: apr.recent,
        reviewsApproved: apr.approved,
        reviewsChanges: apr.changes,
        roleTasksDone: u.roleTasks?.length ?? 0,
        percent,
        status,
        lastActive: lastActive || null,
        activeThisWeek: lastActive >= weekAgo,
        weekly: act.weekly,
      };
    });

    rows.sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name));

    const teamWeekly = Array.from({ length: WEEKS }, (_, i) => rows.reduce((n, r) => n + r.weekly[i], 0));
    const me = rows.find((r) => r.id === viewer.userId) ?? null;
    const reviewers = teamViewer ? rows.length : 0;

    return {
      now,
      weekLabels,
      me: viewer.userId,
      viewer: {
        role: viewer.role,
        roleLabel: roleLabel(viewer.role),
        name: viewer.name,
        department: viewer.department,
        canSeeAll: teamViewer,
        canSeeFeedDetails: fullFeed,
      },
      rows,
      teamWeekly,
      totals: {
        members: rows.length,
        activeThisWeek: rows.filter((r) => r.activeThisWeek).length,
        avgPercent: rows.length ? Math.round(rows.reduce((n, r) => n + r.percent, 0) / rows.length) : 0,
        reviewsDone: rows.reduce((n, r) => n + r.reviewsDone, 0),
        reviews30: rows.reduce((n, r) => n + r.reviews30, 0),
        reviewsThisWeek: rows.reduce((n, r) => n + (r.weekly[WEEKS - 1] ?? 0), 0),
        openAcks: rows.reduce((n, r) => n + r.pendingForAck, 0),
        pendingSignatures: rows.reduce((n, r) => n + r.signaturesPending, 0),
        signed: rows.reduce((n, r) => n + r.signedCount, 0),
        onboardingDone: rows.reduce((n, r) => n + r.onboardingDone, 0),
        onboardingTotal: rows.reduce((n, r) => n + r.onboardingTotal, 0),
        needingAttention: rows.filter((r) => r.status === "attention").length,
      },
      library: {
        total: liveDocs.length,
        published,
        inReview,
        overdueReview,
        requiringAck: ackDocs.length,
      },
      meRow: me,
      reviewers,
      feed: logs
        .filter((l) => teamViewer || String(l.actorId ?? "") === viewer.userId)
        .slice(0, 14)
        .map((l) => ({
          id: String(l._id),
          actor: l.actor,
          action: l.action,
          label: activityLabel(l.action),
          targetType: l.targetType,
          targetId: fullFeed || String(l.actorId ?? "") === viewer.userId ? (l.targetId ?? null) : null,
          detail: fullFeed || String(l.actorId ?? "") === viewer.userId ? (l.detail ?? null) : null,
          at: l._creationTime ?? l.createdAt,
        })),
    };
  },
});
