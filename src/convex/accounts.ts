import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { logAudit } from "./access";
import { roleValidator } from "./schema";
import { invitationOpen } from "./invitations";
import { defined } from "./utils";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { ORG_DOMAIN, isOrgEmail, isOwnerEmail } from "./orgDomain";

/** Ends every signed-in session of a member at once, so removing access takes effect immediately. */
async function signOutEverywhere(ctx: MutationCtx, userId: Id<"users">) {
  const sessions = await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", userId)).collect();
  for (const session of sessions) {
    const tokens = await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", session._id)).collect();
    for (const token of tokens) await ctx.db.delete(token._id);
    await ctx.db.delete(session._id);
  }
  return sessions.length;
}

/**
 * Establish the signed-in member's institutional profile. The first account to
 * sign in becomes the Super Administrator. After that, an account is only let
 * in if an administrator invited its email address; it takes the invited role.
 */
export const ensureProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    // The owner addresses are always the Super Administrator.
    if (isOwnerEmail(user.email) && user.role !== "admin") {
      await ctx.db.patch(userId, { role: "admin", title: user.title || "Super Administrator", accessRevoked: false });
      await logAudit(ctx, { actor: user.email ?? "Owner", actorId: userId, action: "account.created.admin", targetType: "user", targetId: userId, detail: "Owner address: Super Administrator" });
      return { role: "admin" };
    }
    if (user.role) {
      // Members who joined before packs were automatic get theirs the next time they sign in.
      if (isOrgEmail(user.email) && !user.accessRevoked && !isOwnerEmail(user.email)) {
        const pack = await ctx.db.query("starterPacks").withIndex("by_email", (q) => q.eq("email", (user.email ?? "").toLowerCase())).first();
        if (!pack) await ctx.scheduler.runAfter(0, internal.joining.autoPack, { email: user.email!, name: user.name, title: user.title });
      }
      return { role: user.role };
    }

    const members = await ctx.db.query("users").take(200);
    const hasAdmin = members.some((m) => m.role === "admin");

    // An administrator may have invited this address with a role already.
    const email = (user.email ?? "").trim().toLowerCase();
    const external = !isOrgEmail(email);
    const invite = email
      ? (await ctx.db
          .query("invitations")
          .withIndex("by_email", (q) => q.eq("email", email))
          .collect())
          .filter((i) => invitationOpen(i, Date.now()) && (!external || i.allowExternal))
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
          externalAllowed: external ? true : undefined,
        }),
      );
      await ctx.db.patch(invite._id, { acceptedAt: Date.now(), acceptedUserId: userId });
      if (!external) await ctx.scheduler.runAfter(0, internal.joining.autoPack, { email, name: user.name || invite.name, title: invite.title });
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

    // Nobody joins without an invitation. The only exception is the very first
    // account, which sets the Hub up and becomes the Super Administrator.
    if (hasAdmin || external) {
      await ctx.db.patch(userId, { accessRevoked: true });
      await logAudit(ctx, {
        actor: user.name ?? user.email ?? "Unknown",
        actorId: userId,
        action: "account.blocked",
        targetType: "user",
        targetId: userId,
        detail: external ? `Signed in with a non-company address. Only @${ORG_DOMAIN} addresses can use the Hub.` : "Signed in without an invitation. Access was not given.",
      });
      return null;
    }

    const role = "admin";
    await ctx.db.patch(userId, {
      role,
      title: "Super Administrator",
      department: "Digital Systems & Technology",
    });
    await logAudit(ctx, {
      actor: user.name ?? user.email ?? "New member",
      actorId: userId,
      action: "account.created.admin",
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
      "digest",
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
      external: !isOrgEmail(m.email),
      externalAllowed: m.externalAllowed ?? false,
      owner: isOwnerEmail(m.email),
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
    if (args.revoked && isOwnerEmail(target.email)) throw new Error("The owner addresses cannot be removed from the Hub.");
    await ctx.db.patch(args.userId, { accessRevoked: args.revoked });
    // Removing someone signs them out of every device straight away.
    const ended = args.revoked ? await signOutEverywhere(ctx, args.userId) : 0;
    await logAudit(ctx, {
      actor: admin.name ?? admin.email ?? "Administrator",
      actorId: adminId,
      action: args.revoked ? "access.revoked" : "access.restored",
      targetType: "user",
      targetId: args.userId,
      detail: `${target.name ?? target.email ?? "Member"}${args.revoked ? ` (signed out of ${ended} session${ended === 1 ? "" : "s"})` : ""}`,
    });
    return { ok: true };
  },
});

/** Let a non-company address use the Hub, or stop it. Super Administrator only. */
export const setExternalAllowed = mutation({
  args: { userId: v.id("users"), allowed: v.boolean() },
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new Error("Not signed in.");
    const admin = await ctx.db.get(adminId);
    if (!admin || admin.role !== "admin" || admin.accessRevoked) throw new Error("Only a Super Administrator may allow outside addresses.");
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Member not found.");
    if (isOrgEmail(target.email)) return { ok: true };
    await ctx.db.patch(args.userId, { externalAllowed: args.allowed });
    if (!args.allowed) await signOutEverywhere(ctx, args.userId);
    await logAudit(ctx, {
      actor: admin.name ?? admin.email ?? "Administrator",
      actorId: adminId,
      action: args.allowed ? "access.external_allowed" : "access.external_removed",
      targetType: "user",
      targetId: args.userId,
      detail: target.email ?? "Member",
    });
    return { ok: true };
  },
});
