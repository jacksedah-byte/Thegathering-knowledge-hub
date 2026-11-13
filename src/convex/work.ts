/** The work queue: what each person needs to approve, sign, acknowledge or review, plus reminders and bulk approval. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { canReadDocument, canReview, getViewer, logAudit } from "./access";
import { canReadRegister, riskScore } from "../lib/registers";

const DAY = 86_400_000;
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

export const myActions = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const role = viewer.role;
    const admin = role === "admin" || role === "ceo";
    const docs = await ctx.db.query("documents").take(2000);
    const readable = docs.filter((d) => canReadDocument(role, d, viewer.policy));

    const approvals = canReview(role)
      ? readable
          .filter((d) => d.status === "submitted" || d.status === "under_review")
          .map((d) => ({ id: d._id, ref: d.ref, title: d.title, status: d.status, version: d.version, folder: d.folder ?? null, since: d.lastModifiedAt }))
          .sort((a, b) => a.ref.localeCompare(b.ref))
      : [];

    const signatures = [];
    if (viewer.email) {
      const mine = await ctx.db.query("signatureSigners").withIndex("by_email", (q) => q.eq("email", viewer.email.toLowerCase())).take(100);
      for (const s of mine.filter((x) => x.status === "pending")) {
        const req = await ctx.db.get(s.requestId);
        if (req?.status === "pending") signatures.push({ token: s.token, title: req.documentTitle, ref: req.documentRef, sentAt: req.createdAt });
      }
    }

    const acks = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(1000);
    const acked = new Set(acks.map((a) => `${a.documentId}:${a.version}`));
    const acknowledgements = readable
      .filter((d) => d.requiresAck && (d.status === "published" || d.status === "approved") && !acked.has(`${d._id}:${d.version}`))
      .map((d) => ({ id: d._id, ref: d.ref, title: d.title, version: d.version }));

    const soon = plusDays(30);
    const reviews = admin || ["ops", "lead"].includes(role)
      ? readable
          .filter((d) => d.reviewDate && d.reviewDate <= soon && (d.status === "published" || d.status === "approved"))
          .map((d) => ({ id: d._id, ref: d.ref, title: d.title, reviewDate: d.reviewDate!, overdue: d.reviewDate! < today() }))
          .sort((a, b) => a.reviewDate.localeCompare(b.reviewDate))
      : [];

    const retention = admin
      ? docs
          .filter((d) => d.status === "archived" && !d.legalHold)
          .map((d) => {
            const from = d.archivedAt ?? d.lastModifiedAt;
            const due = new Date(from + d.retentionYears * 365 * DAY).toISOString().slice(0, 10);
            return { id: d._id, ref: d.ref, title: d.title, due, retentionYears: d.retentionYears };
          })
          .filter((r) => r.due <= plusDays(60))
      : [];

    const reg = async (key: string) => (canReadRegister(role, key) ? await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", key)).take(1000) : []);
    type Row = Record<string, string> & { id: string };
    const rowsOf = async (key: string): Promise<Row[]> => (await reg(key)).map((r) => ({ ...(r.data as Record<string, string>), id: r._id as string }) as Row);
    const renewals = (await rowsOf("renewals"))
      .filter((r) => r.status !== "Cancelled" && (!r.dueDate || r.dueDate <= plusDays(60) || ["Quote needed", "Confirm", "Due"].includes(r.status)))
      .map((r) => ({ id: r.id, item: r.item, dueDate: r.dueDate ?? null, status: r.status, amount: r.amount ?? "" }));
    const risks = (await reg("risks"))
      .map((r) => ({ id: r._id, data: r.data as Record<string, unknown> }))
      .filter((r) => r.data.status !== "Closed" && riskScore(r.data) >= 15)
      .map((r) => ({ id: r.id, ref: String(r.data.ref ?? ""), risk: String(r.data.risk ?? ""), score: riskScore(r.data), owner: String(r.data.owner ?? "") }));
    const claims = (await rowsOf("expenseClaims"))
      .filter((r) => r.status === "Submitted" || r.status === "Approved")
      .map((r) => ({ id: r.id, claimant: String(r.claimant ?? ""), amount: Number(r.amount ?? 0), status: String(r.status) }));
    const dataRequests = (await rowsOf("dataRequests"))
      .filter((r) => ["Open", "In progress"].includes(r.status))
      .map((r) => ({ id: r.id, requester: r.requester, type: r.type, dueDate: r.dueDate }));

    const total = approvals.length + signatures.length + acknowledgements.length + reviews.length + renewals.length + risks.length + claims.length + dataRequests.length + retention.length;
    return { role, approvals, signatures, acknowledgements, reviews, retention, renewals, risks, claims, dataRequests, total };
  },
});

/** Approve several records at once, with one decision note. Reviewers only. */
export const bulkApprove = mutation({
  args: { documentIds: v.array(v.id("documents")), comments: v.string() },
  handler: async (ctx, { documentIds, comments }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canReview(viewer.role)) throw new Error("Your role does not permit approval decisions.");
    if (!comments.trim()) throw new Error("Record a decision note before approving.");
    if (documentIds.length > 100) throw new Error("Approve up to 100 records at a time.");
    const now = Date.now();
    let approved = 0;
    for (const id of documentIds) {
      const doc = await ctx.db.get(id);
      if (!doc || !canReadDocument(viewer.role, doc, viewer.policy)) continue;
      if (!["submitted", "under_review"].includes(doc.status)) continue;
      await ctx.db.patch(id, { status: "approved", approvedBy: viewer.name, approvedAt: now, lastModifiedAt: now, lastModifiedBy: viewer.name });
      await ctx.db.insert("approvals", { documentId: id, reviewer: viewer.name, reviewerId: viewer.userId, decision: "approved", comments: comments.trim(), version: doc.version, createdAt: now });
      await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "approval.approved", targetType: "document", targetId: doc.ref, detail: `Bulk approval: ${comments.trim()}` });
      await ctx.scheduler.runAfter(approved * 500, internal.docGenNode.regenerate, { documentId: id });
      approved++;
    }
    if (approved) {
      await ctx.db.insert("notifications", { title: `${approved} documents approved`, body: `Approved by ${viewer.name}: ${comments.trim()}`, kind: "approval", link: "/documents", readBy: [], createdAt: now });
    }
    return { approved };
  },
});

async function remindOnce(ctx: MutationCtx, key: string, n: { title: string; body: string; link?: string; audienceRole?: string }) {
  const seen = await ctx.db.query("reminderLog").withIndex("by_key", (q) => q.eq("key", key)).first();
  if (seen) return false;
  await ctx.db.insert("reminderLog", { key, at: Date.now() });
  await ctx.db.insert("notifications", { title: n.title, body: n.body, kind: "reminder", link: n.link, audienceRole: n.audienceRole, readBy: [], createdAt: Date.now() });
  return true;
}

/** Runs daily: review dates, renewals, data requests and retention. */
export const dailyReminders = internalMutation({
  args: {},
  handler: async (ctx) => {
    const t = today();
    let sent = 0;
    const docs = await ctx.db.query("documents").take(2000);
    for (const d of docs) {
      if (!d.reviewDate || !["published", "approved"].includes(d.status)) continue;
      if (d.reviewDate <= plusDays(30) && (await remindOnce(ctx, `review:${d._id}:${d.reviewDate}:30`, { title: `Review due: ${d.title}`, body: `${d.ref} is due for review on ${d.reviewDate}.`, link: `/documents/${d._id}`, audienceRole: "ops" }))) sent++;
    }
    const renewals = await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", "renewals")).take(500);
    for (const r of renewals) {
      const data = r.data as Record<string, string>;
      if (!data.dueDate || data.status === "Cancelled") continue;
      for (const days of [30, 7]) {
        if (data.dueDate <= plusDays(days) && data.dueDate >= t && (await remindOnce(ctx, `renewal:${r._id}:${data.dueDate}:${days}`, { title: `Renewal in ${days} days or less: ${data.item}`, body: `${data.item} (${data.amount ?? ""}) is due on ${data.dueDate}.`, link: "/registers?tab=renewals", audienceRole: "finance" }))) sent++;
      }
    }
    const requests = await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", "dataRequests")).take(500);
    for (const r of requests) {
      const data = r.data as Record<string, string>;
      if (!["Open", "In progress"].includes(data.status) || !data.dueDate) continue;
      if (data.dueDate <= plusDays(3) && (await remindOnce(ctx, `dsr:${r._id}:${data.dueDate}`, { title: `Data request due: ${data.requester}`, body: `A ${data.type?.toLowerCase()} request is due on ${data.dueDate}.`, link: "/registers?tab=dataRequests", audienceRole: "ceo" }))) sent++;
    }
    for (const d of docs) {
      if (d.status !== "archived" || d.legalHold) continue;
      const due = new Date((d.archivedAt ?? d.lastModifiedAt) + d.retentionYears * 365 * DAY).toISOString().slice(0, 10);
      if (due <= plusDays(30) && (await remindOnce(ctx, `retention:${d._id}:${due}`, { title: `Retention review: ${d.title}`, body: `${d.ref} reaches the end of its ${d.retentionYears}-year retention period on ${due}. Decide whether to dispose of it or keep it.`, link: `/documents/${d._id}`, audienceRole: "ceo" }))) sent++;
    }
    return { sent };
  },
});
