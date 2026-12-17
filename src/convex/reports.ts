/** Usage and compliance report for administrators: reads, downloads, unsigned and unacknowledged records. */
import { query } from "./_generated/server";
import { getViewer } from "./access";

const DAY = 86_400_000;

export const usage = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) return null;
    const now = Date.now();
    const since = now - 30 * DAY;

    const docs = await ctx.db.query("documents").take(2000);
    const docByRef = new Map(docs.map((d) => [d.ref, d]));
    const docById = new Map(docs.map((d) => [d._id as string, d]));

    // Reads: every registered view, plus read receipts for shared records.
    const views = await ctx.db.query("recentViews").take(5000);
    const receipts = await ctx.db.query("shareReceipts").take(5000);
    const viewCount = new Map<string, { total: number; recent: number }>();
    const bump = (id: string, at: number) => {
      const cur = viewCount.get(id) ?? { total: 0, recent: 0 };
      cur.total++;
      if (at >= since) cur.recent++;
      viewCount.set(id, cur);
    };
    for (const v of views) bump(v.documentId, v.at);
    for (const r of receipts) {
      const cur = viewCount.get(r.documentId) ?? { total: 0, recent: 0 };
      cur.total += r.opens;
      cur.recent += r.lastOpenedAt >= since ? r.opens : 0;
      viewCount.set(r.documentId, cur);
    }

    // Downloads and other actions from the audit trail.
    const logs = await ctx.db.query("auditLogs").withIndex("by_created").order("desc").take(5000);
    const downloads = new Map<string, number>();
    for (const l of logs) {
      if (l.action === "document.downloaded" && l.targetId) {
        downloads.set(l.targetId, (downloads.get(l.targetId) ?? 0) + 1);
      }
    }

    const topDocs = [...viewCount.entries()]
      .map(([id, c]) => {
        const d = docById.get(id);
        return {
          id,
          ref: d?.ref ?? "—",
          title: d?.title ?? "Removed record",
          category: d?.category ?? "",
          views: c.total,
          views30: c.recent,
          downloads: d ? downloads.get(d.ref) ?? 0 : 0,
        };
      })
      .sort((a, b) => b.views - a.views)
      .slice(0, 20);

    // Unsigned documents: pending signature requests and signers.
    const requests = await ctx.db.query("signatureRequests").withIndex("by_status", (q) => q.eq("status", "pending")).take(500);
    const unsigned = [];
    for (const r of requests) {
      const signers = await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", r._id)).take(50);
      const pending = signers.filter((s) => s.status === "pending");
      unsigned.push({
        id: r._id,
        documentId: r.documentId,
        ref: r.documentRef,
        title: r.documentTitle,
        createdAt: r.createdAt,
        waiting: pending.length,
        signers: pending.map((s) => s.name).join(", "),
      });
    }

    // Unacknowledged policies and documents that need acknowledgement.
    const needAck = docs.filter((d) => d.requiresAck && d.status === "published");
    const acks = await ctx.db.query("acknowledgements").take(5000);
    const members = (await ctx.db.query("users").take(1000)).filter((u) => u.role && !u.accessRevoked && u.role !== "partner");
    const unacknowledged = needAck.map((d) => {
      const done = new Set(acks.filter((a) => a.documentId === d._id && a.version === d.version).map((a) => a.userId));
      return {
        id: d._id,
        ref: d.ref,
        title: d.title,
        version: d.version,
        acknowledged: done.size,
        members: members.length,
        outstanding: Math.max(members.length - done.size, 0),
      };
    }).sort((a, b) => b.outstanding - a.outstanding);

    const links = await ctx.db.query("shareLinks").take(2000);
    const activeLinks = links.filter((l) => !l.revoked && l.expiresAt > now).length;

    return {
      generatedAt: now,
      totals: {
        documents: docs.length,
        published: docs.filter((d) => d.status === "published").length,
        archived: docs.filter((d) => d.status === "archived").length,
        members: members.length,
        totalViews: [...viewCount.values()].reduce((s, c) => s + c.total, 0),
        views30: [...viewCount.values()].reduce((s, c) => s + c.recent, 0),
        downloads30: logs.filter((l) => l.action === "document.downloaded" && l.createdAt >= since).length,
        pendingSignatures: requests.length,
        activeLinks,
      },
      topDocs,
      unsigned,
      unacknowledged,
      recentDownloads: logs
        .filter((l) => l.action === "document.downloaded" && l.createdAt >= since)
        .slice(0, 50)
        .map((l) => ({ at: l.createdAt, actor: l.actor, ref: l.targetId ?? "", title: l.detail ?? "" })),
      docCount: docByRef.size,
    };
  },
});
