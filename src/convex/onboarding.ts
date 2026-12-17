import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { canReadDocument, getViewer, isPrivileged, logAudit, needsOnboardingApproval } from "./access";

const FOLDERS = ["Read first", "Policies", "Sign and return", "Templates"] as const;

const ROLE_LABELS: Record<string, string> = {
  admin: "Super Administrator",
  ceo: "Founder & CEO",
  ops: "Director of Operations",
  lead: "Functional Lead",
  manager: "Project / Event Manager",
  finance: "Finance Manager",
  comms: "Communications & Marketing Lead",
  partnerships: "Partnerships & Sponsorships Lead",
  collaborator: "Collaborator",
  volunteer: "Volunteer",
  partner: "External Partner",
};

const APPROVER_ROLES = ["admin", "ceo", "ops"];

/** The pack documents this person may read, with their own progress. */
async function packFor(ctx: QueryCtx | MutationCtx, viewer: NonNullable<Awaited<ReturnType<typeof getViewer>>>) {
  const docs = (
    await ctx.db
      .query("documents")
      .withIndex("by_category", (q) => q.eq("category", "onboarding"))
      .collect()
  )
    .filter((d) => d.status !== "archived" && canReadDocument(viewer, d, viewer.policy))
    .sort((a, b) => a.ref.localeCompare(b.ref));
  const progress = await ctx.db
    .query("onboardingProgress")
    .withIndex("by_user", (q) => q.eq("userId", viewer.userId))
    .collect();
  const acks = await ctx.db
    .query("acknowledgements")
    .withIndex("by_user", (q) => q.eq("userId", viewer.userId))
    .collect();
  const items = docs.map((d) => {
    const acknowledged = acks.some((a) => a.documentId === d._id && a.version === d.version);
    const done = progress.some((p) => p.ref === d.ref);
    return {
      _id: d._id,
      ref: d.ref,
      title: d.title,
      description: d.description,
      folder: d.subcategory ?? "Read first",
      status: d.status,
      version: d.version,
      requiresAck: d.requiresAck,
      files: d.files ?? [],
      acknowledged,
      done: done || acknowledged,
    };
  });
  const total = items.length;
  const completed = items.filter((i) => i.done).length;
  return { items, total, completed };
}

/** Tell the people who approve new members that a pack is waiting. */
async function tellApprovers(
  ctx: MutationCtx,
  who: { name: string; role: string; department: string },
  completed: number,
  total: number,
) {
  const now = Date.now();
  for (const audience of ["admin", "ceo"]) {
    await ctx.db.insert("notifications", {
      title: `Onboarding finished: ${who.name}`,
      body: `${who.name} (${ROLE_LABELS[who.role] ?? who.role}${who.department ? ` · ${who.department}` : ""}) completed ${completed} of ${total} pack documents and is waiting for approval.`,
      kind: "onboarding",
      link: "/onboarding",
      audienceRole: audience,
      readBy: [],
      createdAt: now,
    });
  }
}

/** The information pack, grouped by folder, with the viewer's own progress and approval state. */
export const pack = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const user = await ctx.db.get(viewer.userId);
    const { items, total, completed } = await packFor(ctx, viewer);
    const submittedAt = user?.onboardingSubmittedAt;
    const approvedAt = user?.onboardingApprovedAt;
    const requiresApproval = needsOnboardingApproval(viewer.role, approvedAt);
    const pending = items.filter((i) => !i.done).length;
    return {
      folders: FOLDERS.map((name) => ({ name, items: items.filter((i) => i.folder === name) })),
      total,
      completed,
      percent: total ? Math.round((completed / total) * 100) : 0,
      role: viewer.role,
      roleLabel: ROLE_LABELS[viewer.role] ?? viewer.role,
      department: viewer.department,
      requiresApproval,
      submittedAt: submittedAt ?? null,
      approvedAt: approvedAt ?? null,
      approvedBy: user?.onboardingApprovedBy ?? null,
      /** All documents are ticked, nothing has been sent yet. */
      canSubmit: total > 0 && pending === 0 && !submittedAt && !approvedAt,
      awaitingApproval: Boolean(submittedAt && !approvedAt && requiresApproval),
      canSeeTeam: isPrivileged(viewer.role) || ["ops", "lead", "manager"].includes(viewer.role),
    };
  },
});

/** Send a finished pack for approval. */
export const submit = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Please sign in.");
    const user = await ctx.db.get(viewer.userId);
    if (user?.onboardingApprovedAt) return { ok: true, already: true };
    const { total, completed, items } = await packFor(ctx, viewer);
    if (total === 0) throw new Error("The information pack has not been added yet.");
    if (items.some((i) => !i.done)) throw new Error("Finish every document in the pack first.");
    if (!user?.onboardingSubmittedAt) {
      await ctx.db.patch(viewer.userId, { onboardingSubmittedAt: Date.now() });
      await tellApprovers(ctx, viewer, completed, total);
      await logAudit(ctx, {
        actor: viewer.name,
        actorId: viewer.userId,
        action: "onboarding.submitted",
        targetType: "user",
        targetId: viewer.userId,
        detail: `${completed} of ${total} pack documents complete`,
      });
    }
    return { ok: true };
  },
});

/** Members waiting for a Super Administrator to approve their pack. */
export const pending = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !APPROVER_ROLES.includes(viewer.role)) return [];
    const users = (await ctx.db.query("users").take(300)).filter(
      (u) => !u.isAnonymous && !u.accessRevoked && u.onboardingSubmittedAt && !u.onboardingApprovedAt,
    );
    const rows = [];
    for (const u of users) {
      const role = (u.role as string | undefined) ?? "collaborator";
      const progress = await ctx.db
        .query("onboardingProgress")
        .withIndex("by_user", (q) => q.eq("userId", u._id))
        .collect();
      const acks = await ctx.db
        .query("acknowledgements")
        .withIndex("by_user", (q) => q.eq("userId", u._id))
        .collect();
      rows.push({
        userId: u._id,
        name: u.name ?? u.email ?? "Member",
        email: u.email ?? "",
        role,
        roleLabel: ROLE_LABELS[role] ?? role,
        department: u.department ?? "",
        submittedAt: u.onboardingSubmittedAt ?? 0,
        read: progress.length,
        acknowledged: acks.length,
      });
    }
    return rows.sort((a, b) => b.submittedAt - a.submittedAt);
  },
});

/** Approve a member, which opens the records outside their own department. */
export const approve = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !APPROVER_ROLES.includes(viewer.role)) {
      throw new Error("Only an administrator or operations lead can approve onboarding.");
    }
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("This person no longer has an account.");
    if (!user.onboardingSubmittedAt) throw new Error("This person has not sent their pack yet.");
    await ctx.db.patch(args.userId, {
      onboardingApprovedAt: Date.now(),
      onboardingApprovedBy: viewer.name,
      onboardedAt: Date.now(),
    });
    await ctx.db.insert("notifications", {
      title: "Your onboarding is approved",
      body: `${viewer.name} approved your information pack. The rest of the Knowledge Hub is now open to you.`,
      kind: "onboarding",
      link: "/onboarding",
      audienceUser: args.userId,
      readBy: [],
      createdAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "onboarding.approved",
      targetType: "user",
      targetId: args.userId,
      detail: `Approved onboarding for ${user.name ?? user.email ?? args.userId}`,
    });
    return { ok: true };
  },
});

/** Mark a pack document as read or returned (or undo it). Policies are completed by acknowledging them. */
export const setDone = mutation({
  args: { ref: v.string(), done: v.boolean() },
  handler: async (ctx, { ref, done }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Please sign in.");
    const existing = await ctx.db
      .query("onboardingProgress")
      .withIndex("by_user_ref", (q) => q.eq("userId", viewer.userId).eq("ref", ref))
      .first();
    if (done && !existing) {
      await ctx.db.insert("onboardingProgress", {
        userId: viewer.userId,
        ref,
        completedAt: Date.now(),
      });
      await logAudit(ctx, {
        actor: viewer.name,
        actorId: viewer.userId,
        action: "onboarding.completed",
        targetType: "document",
        targetId: ref,
      });
    }
    if (!done && existing) await ctx.db.delete(existing._id);

    // Completing the last document sends the pack for approval on its own.
    if (done) {
      const user = await ctx.db.get(viewer.userId);
      if (!user?.onboardingSubmittedAt && !user?.onboardingApprovedAt) {
        const { total, completed, items } = await packFor(ctx, viewer);
        if (total > 0 && items.every((i) => i.done)) {
          await ctx.db.patch(viewer.userId, { onboardingSubmittedAt: Date.now() });
          await tellApprovers(ctx, viewer, completed, total);
          await logAudit(ctx, {
            actor: viewer.name,
            actorId: viewer.userId,
            action: "onboarding.submitted",
            targetType: "user",
            targetId: viewer.userId,
            detail: `${completed} of ${total} pack documents complete`,
          });
        }
      }
    }
    return { ok: true };
  },
});

/** Onboarding progress across the team, for leadership and leads. */
export const team = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !(isPrivileged(viewer.role) || ["ops", "lead", "manager"].includes(viewer.role))) return null;
    const docs = await ctx.db.query("documents").withIndex("by_category", (q) => q.eq("category", "onboarding")).collect();
    const live = docs.filter((d) => d.status !== "archived");
    const users = (await ctx.db.query("users").take(300)).filter((u) => !u.isAnonymous && !u.accessRevoked);
    const rows = [];
    for (const u of users) {
      const progress = await ctx.db.query("onboardingProgress").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
      const acks = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
      const relevant = live.filter((d) => canReadDocument({ role: (u.role as string | undefined) ?? "collaborator", userId: u._id, department: u.department }, d, viewer.policy));
      const done = relevant.filter((d) => progress.some((p) => p.ref === d.ref) || acks.some((a) => a.documentId === d._id && a.version === d.version));
      const policies = relevant.filter((d) => d.requiresAck);
      const documents = relevant.map((d) => {
        const p = progress.find((x) => x.ref === d.ref);
        const a = acks.find((x) => x.documentId === d._id && x.version === d.version);
        return {
          _id: d._id,
          ref: d.ref,
          title: d.title,
          requiresAck: d.requiresAck,
          done: Boolean(p) || Boolean(a),
          acknowledged: Boolean(a),
          completedAt: p?.completedAt ?? (a ? a.acknowledgedAt : null),
        };
      });
      rows.push({
        userId: u._id,
        name: u.name ?? u.email ?? "Member",
        role: (u.role as string | undefined) ?? "collaborator",
        total: relevant.length,
        completed: done.length,
        policiesAcknowledged: policies.filter((d) => acks.some((a) => a.documentId === d._id && a.version === d.version)).length,
        policies: policies.length,
        submittedAt: u.onboardingSubmittedAt ?? null,
        approvedAt: u.onboardingApprovedAt ?? null,
        documents,
      });
    }
    return rows.sort((a, b) => a.completed / Math.max(1, a.total) - b.completed / Math.max(1, b.total));
  },
});
