import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { logAudit } from "./access";
import { roleValidator } from "./schema";
import { defined } from "./utils";

/**
 * Establish the signed-in member's institutional profile. The first account to
 * sign in becomes the Super Administrator; later accounts start with the
 * least-privilege collaborator role and are elevated deliberately.
 */
export const ensureProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    if (user.role) return { role: user.role };

    const members = await ctx.db.query("users").take(200);
    const hasAdmin = members.some((m) => m.role === "admin");

    // An administrator may have invited this address with a role already.
    const email = (user.email ?? "").trim().toLowerCase();
    const invite = email
      ? (await ctx.db
          .query("invitations")
          .withIndex("by_email", (q) => q.eq("email", email))
          .collect())
          .filter((i) => !i.acceptedAt && !i.cancelledAt)
          .sort((a, b) => b.invitedAt - a.invitedAt)[0]
      : undefined;
    if (invite && hasAdmin) {
      await ctx.db.patch(
        userId,
        defined({
          role: invite.role,
          name: user.name || invite.name,
          title: invite.title,
          department: invite.department,
          engagementEnd: invite.engagementEnd,
        }),
      );
      await ctx.db.patch(invite._id, { acceptedAt: Date.now(), acceptedUserId: userId });
      await logAudit(ctx, {
        actor: invite.name ?? email,
        actorId: userId,
        action: "account.created",
        targetType: "user",
        targetId: userId,
        detail: `Joined from an invitation by ${invite.invitedBy}. Role: ${invite.role}`,
      });
      return { role: invite.role };
    }

    const role = hasAdmin ? "collaborator" : "admin";
    await ctx.db.patch(userId, {
      role,
      title: hasAdmin ? "Project collaborator" : "Super Administrator",
      department: hasAdmin ? "Project team" : "Digital Systems & Technology",
    });
    await logAudit(ctx, {
      actor: user.name ?? user.email ?? "New member",
      actorId: userId,
      action: hasAdmin ? "account.created" : "account.created.admin",
      targetType: "user",
      targetId: userId,
      detail: `Initial role: ${role}`,
    });
    return { role };
  },
});

export const setNotificationPreferences = mutation({
  args: { mutedKinds: v.array(v.string()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not signed in.");
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Member not found.");
    const allowed = [
      "review",
      "approval",
      "publication",
      "access",
      "contract",
      "acknowledgement",
    ];
    const mutedKinds = Array.from(new Set(args.mutedKinds)).filter((kind) =>
      allowed.includes(kind),
    );
    await ctx.db.patch(userId, { notificationMutes: mutedKinds });
    await logAudit(ctx, {
      actor: user.name ?? user.email ?? "Member",
      actorId: userId,
      action: "notifications.preferences_updated",
      targetType: "user",
      targetId: userId,
      detail:
        mutedKinds.length > 0
          ? `Muted: ${mutedKinds.join(", ")}`
          : "All notification categories enabled.",
    });
    return { mutedKinds };
  },
});

/** Member directory for administrators. */
export const directory = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const me = await ctx.db.get(userId);
    if (!me || me.role !== "admin") return [];
    const members = await ctx.db.query("users").take(200);
    return members.map((m) => ({
      _id: m._id,
      name: m.name ?? "Unnamed member",
      email: m.email ?? "—",
      role: m.role ?? "collaborator",
      title: m.title ?? "",
      department: m.department ?? "",
      isAnonymous: m.isAnonymous ?? false,
      accessRevoked: m.accessRevoked ?? false,
      engagementEnd: m.engagementEnd,
    }));
  },
});

export const setRole = mutation({
  args: {
    userId: v.id("users"),
    role: roleValidator,
    name: v.optional(v.string()),
    title: v.optional(v.string()),
    department: v.optional(v.string()),
    engagementEnd: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new Error("Not signed in.");
    const admin = await ctx.db.get(adminId);
    if (!admin || admin.role !== "admin") {
      throw new Error("Only a Super Administrator may change roles.");
    }
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Member not found.");

    if (target.role === "admin" && args.role !== "admin") {
      const members = await ctx.db.query("users").take(200);
      const admins = members.filter(
        (m) => m.role === "admin" && !m.accessRevoked,
      );
      if (admins.length <= 1) {
        throw new Error("The system must retain at least one active administrator.");
      }
    }

    await ctx.db.patch(
      args.userId,
      defined({
        role: args.role,
        name: args.name?.trim() || target.name,
        title: args.title ?? target.title,
        department: args.department ?? target.department,
        engagementEnd: args.engagementEnd ?? target.engagementEnd,
      }),
    );
    await logAudit(ctx, {
      actor: admin.name ?? admin.email ?? "Administrator",
      actorId: adminId,
      action: "permission.role_changed",
      targetType: "user",
      targetId: args.userId,
      detail: `${target.name ?? target.email ?? "Member"}: ${target.role ?? "none"} to ${args.role}`,
    });
    return { ok: true };
  },
});

export const setAccessRevoked = mutation({
  args: { userId: v.id("users"), revoked: v.boolean() },
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new Error("Not signed in.");
    const admin = await ctx.db.get(adminId);
    if (!admin || admin.role !== "admin") {
      throw new Error("Only a Super Administrator may revoke access.");
    }
    if (args.userId === adminId) {
      throw new Error("You cannot revoke your own administrator access.");
    }
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Member not found.");
    await ctx.db.patch(args.userId, { accessRevoked: args.revoked });
    await logAudit(ctx, {
      actor: admin.name ?? admin.email ?? "Administrator",
      actorId: adminId,
      action: args.revoked ? "access.revoked" : "access.restored",
      targetType: "user",
      targetId: args.userId,
      detail: target.name ?? target.email ?? "Member",
    });
    return { ok: true };
  },
});
