/**
 * Department progress: how far each team is from a healthy library, and the duties the
 * team must cover. One view serves every department, for the roles that may see it.
 */
import { query } from "./_generated/server";
import { getViewer, isPrivileged, sameDepartment } from "./access";
import { departmentNames } from "./departments";
import { areaFor } from "../lib/role-tasks";

const DAY = 86_400_000;
const LEADERSHIP = ["admin", "ceo", "ops", "lead", "manager", "finance", "comms", "partnerships"];

export const progress = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    if (!LEADERSHIP.includes(viewer.role) && viewer.role !== "collaborator" && viewer.role !== "volunteer") return null;

    const { names } = await departmentNames(ctx);
    const users = (await ctx.db.query("users").take(1000)).filter((u) => u.role && !u.accessRevoked && u.role !== "partner");
    const docs = (await ctx.db.query("documents").take(4000)).filter((d) => d.status !== "superseded");
    const today = new Date().toISOString().slice(0, 10);
    const monthAgo = Date.now() - 30 * DAY;
    const admin = isPrivileged(viewer.role);
    const mine = viewer.department?.trim();

    const allNames = Array.from(
      new Map(
        [...names, ...users.map((u) => u.department ?? ""), ...docs.map((d) => d.department ?? "")]
          .filter((n) => n && n.trim())
          .map((n) => [n.trim().toLowerCase(), n.trim()]),
      ).values(),
    ).sort((a, b) => a.localeCompare(b));

    const visible = admin || ["ceo", "ops", "lead", "manager", "finance", "comms", "partnerships"].includes(viewer.role)
      ? allNames
      : allNames.filter((n) => sameDepartment(n, mine) || sameDepartment(n, viewer.department));

    const rows = visible.map((name) => {
      const team = users.filter((u) => sameDepartment(u.department, name));
      const teamDocs = docs.filter((d) => sameDepartment(d.department, name));
      const published = teamDocs.filter((d) => d.status === "published" || d.status === "approved").length;
      const inReview = teamDocs.filter((d) => d.status === "submitted" || d.status === "under_review").length;
      const overdueReview = teamDocs.filter((d) => d.reviewDate && d.reviewDate < today && d.status !== "archived").length;
      const stale = teamDocs.filter((d) => d.lastModifiedAt < monthAgo && d.status !== "archived").length;
      const needsAck = teamDocs.filter((d) => d.requiresAck && d.status === "published").length;
      const total = teamDocs.length;
      const health = total ? Math.round((published / total) * 100) : 0;
      const roles = Array.from(new Set(team.map((u) => String(u.role))));
      const onboardingWaiting = team.filter((u) => u.onboardingSubmittedAt && !u.onboardingApprovedAt).length;
      const area = areaFor(roles[0], name);
      return {
        name,
        members: team.length,
        documents: total,
        published,
        inReview,
        overdueReview,
        stale,
        needsAck,
        onboardingWaiting,
        health,
        area,
        roles,
      };
    });

    const openReviews = rows.reduce((n, r) => n + r.inReview, 0);
    const overdue = rows.reduce((n, r) => n + r.overdueReview, 0);
    const waitingAcks = rows.reduce((n, r) => n + r.needsAck, 0);

    return {
      rows,
      totals: {
        departments: rows.length,
        members: rows.reduce((n, r) => n + r.members, 0),
        documents: rows.reduce((n, r) => n + r.documents, 0),
        openReviews,
        overdue,
        waitingAcks,
      },
      canSeeAll: visible.length === allNames.length,
    };
  },
});
