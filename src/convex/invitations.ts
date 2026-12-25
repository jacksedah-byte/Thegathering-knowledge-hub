import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";
import { roleValidator } from "./schema";
import { defined } from "./utils";
import { ORG_DOMAIN, isOrgEmail, isOwnerEmail, ownerAccountExists } from "./orgDomain";
import { holidayLogo } from "../lib/holiday";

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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function requireAdmin(ctx: Parameters<typeof getViewer>[0]) {
  const viewer = await getViewer(ctx);
  if (!viewer || viewer.role !== "admin") {
    throw new Error("Only a Super Administrator can manage invitations.");
  }
  return viewer;
}

/** Open and recent invitations, for the Administration page. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return [];
    const rows = await ctx.db.query("invitations").order("desc").take(100);
    return rows.map((r) => ({
      _id: r._id,
      email: r.email,
      name: r.name ?? "",
      role: r.role as string,
      title: r.title ?? "",
      department: r.department ?? "",
      invitedBy: r.invitedBy,
      invitedAt: r.invitedAt,
      emailedAt: r.emailedAt,
      emailError: r.emailError,
      acceptedAt: r.acceptedAt,
      cancelledAt: r.cancelledAt,
      status: r.cancelledAt ? "cancelled" : r.acceptedAt ? "accepted" : "pending",
    }));
  },
});

/**
 * Invite someone by email with the role they will have. When they first sign
 * in with that address they get the role, title and department straight away.
 * If they already have an account, their role is changed instead.
 */
export const invite = mutation({
  args: {
    email: v.string(),
    name: v.optional(v.string()),
    role: roleValidator,
    title: v.optional(v.string()),
    department: v.optional(v.string()),
    engagementEnd: v.optional(v.string()),
    sendEmail: v.optional(v.boolean()),
    /** Required for an address that is not @thegatheringandco.online. */
    allowExternal: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const email = args.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new Error("Enter a valid email address.");
    const external = !isOrgEmail(email);
    if (external && !args.allowExternal) {
      throw new Error(`Only @${ORG_DOMAIN} addresses can use the Hub. To let this outside address in, tick “Allow this non-company address”.`);
    }
    if (args.role === "user" || args.role === "member") {
      throw new Error("Choose one of the current roles.");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .first();
    // An existing record (for example one that was removed before) is brought
    // back and updated, so the person can be invited and sign in again.
    let restored = false;
    if (existing) {
      await ctx.db.patch(
        existing._id,
        defined({
          role: args.role,
          name: args.name?.trim() || existing.name,
          title: args.title?.trim() || existing.title,
          department: args.department?.trim() || existing.department,
          engagementEnd: args.engagementEnd || existing.engagementEnd,
          accessRevoked: false,
          externalAllowed: external ? true : existing.externalAllowed,
        }),
      );
      restored = Boolean(existing.role || existing.accessRevoked);
    }

    // Replace any open invitation for the same address.
    const open = await ctx.db
      .query("invitations")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();
    for (const row of open) {
      if (!row.acceptedAt && !row.cancelledAt) {
        await ctx.db.patch(row._id, { cancelledAt: Date.now() });
      }
    }

    const id = await ctx.db.insert(
      "invitations",
      defined({
        email,
        name: args.name?.trim() || undefined,
        role: args.role,
        title: args.title?.trim() || undefined,
        department: args.department?.trim() || undefined,
        engagementEnd: args.engagementEnd || undefined,
        allowExternal: external ? true : undefined,
        invitedBy: admin.name,
        invitedAt: Date.now(),
      }),
    );
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: "member.invited",
      targetType: "invitation",
      targetId: id,
      detail: `${email} as ${ROLE_LABELS[args.role] ?? args.role}${external ? " (non-company address allowed)" : ""}${restored ? " (existing record updated and access restored)" : ""}`,
    });
    if (args.sendEmail !== false) {
      await ctx.scheduler.runAfter(0, internal.invitations.sendEmail, { id });
    }
    // A company address gets its role's documents to read and sign straight away, with a deadline.
    if (!external) {
      await ctx.scheduler.runAfter(5_000, internal.joining.autoPack, { email, name: args.name?.trim() || undefined, title: args.title?.trim() || undefined, inviterId: admin.userId });
    }
    return { id };
  },
});

export const resend = mutation({
  args: { id: v.id("invitations") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get(args.id);
    if (!row || row.acceptedAt || row.cancelledAt) {
      throw new Error("This invitation is no longer open.");
    }
    // Sending it again gives the person a fresh 14 days.
    await ctx.db.patch(args.id, { invitedAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.invitations.sendEmail, { id: args.id });
    return { ok: true };
  },
});

export const cancel = mutation({
  args: { id: v.id("invitations") },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const row = await ctx.db.get(args.id);
    if (!row || row.acceptedAt || row.cancelledAt) return { ok: true };
    await ctx.db.patch(args.id, { cancelledAt: Date.now() });
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: "member.invitation_cancelled",
      targetType: "invitation",
      targetId: args.id,
      detail: row.email,
    });
    return { ok: true };
  },
});

/** An invitation that is not used within this many days stops working; Resend starts the clock again. */
export const INVITE_DAYS = 14;
export function invitationOpen(i: { acceptedAt?: number; cancelledAt?: number; invitedAt: number }, now: number) {
  return !i.acceptedAt && !i.cancelledAt && now - i.invitedAt <= INVITE_DAYS * 86_400_000;
}

/**
 * May a sign-in code be emailed to this address? Only to members whose access
 * is live, to people holding an open invitation, or to the very first person
 * setting the Hub up. Everyone else gets nothing.
 */
export const codeAllowed = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!email) return false;
    // Accounts keep the address as it was first typed, so look for that spelling too.
    const typed = args.email.trim();
    const accounts = [];
    for (const address of new Set([email, typed])) {
      accounts.push(...(await ctx.db.query("users").withIndex("email", (q) => q.eq("email", address)).collect()));
    }
    if (accounts.some((u) => u.accessRevoked)) return false;
    // The owner addresses are always the Super Administrator.
    if (isOwnerEmail(email)) return true;
    const invites = (await ctx.db.query("invitations").withIndex("by_email", (q) => q.eq("email", email)).collect()).filter((i) => invitationOpen(i, Date.now()));
    if (!isOrgEmail(email)) {
      // A personal or outside address only gets in when the Super Administrator allowed it.
      if (accounts.some((u) => u.role && u.externalAllowed)) return true;
      if (invites.some((i) => i.allowExternal)) return true;
      if (accounts.some((u) => u.role === "admin")) return !(await ownerAccountExists(ctx));
      return false;
    }
    if (accounts.some((u) => u.role)) return true;
    if (invites.length) return true;
    const members = await ctx.db.query("users").take(500);
    return !members.some((m) => m.role === "admin");
  },
});

/** Keep a record of sign-in attempts from addresses that have not been invited. */
export const recordBlocked = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase().slice(0, 200);
    const hourAgo = Date.now() - 3_600_000;
    const recent = await ctx.db.query("auditLogs").order("desc").take(200);
    const sameHour = recent.filter((r) => r.action === "signin.blocked" && r.createdAt > hourAgo);
    // One entry an hour per address, and a ceiling overall, so the log cannot be flooded.
    if (sameHour.some((r) => r.targetId === email) || sameHour.length >= 30) return;
    await logAudit(ctx, { actor: "Sign-in page", action: "signin.blocked", targetType: "user", targetId: email, detail: isOrgEmail(email) ? "A sign-in code was requested for a company address that has not been invited. No code was sent." : "A sign-in code was requested for a non-company address. Only company addresses can use the Hub. No code was sent." });
    if (sameHour.length === 0) {
      await ctx.db.insert("notifications", { title: "Sign-in attempt from an uninvited address", body: `${email} asked for a sign-in code and was not sent one. If this is someone you want in the Hub, invite them from Administration.`, kind: "security", link: "/admin", audienceRole: "admin", readBy: [], createdAt: Date.now() });
    }
  },
});

export const getForEmail = internalQuery({
  args: { id: v.id("invitations") },
  handler: async (ctx, args) => ctx.db.get(args.id),
});

export const markEmailed = internalMutation({
  args: { id: v.id("invitations"), error: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await ctx.db.patch(
      args.id,
      args.error ? { emailError: args.error } : { emailedAt: Date.now(), emailError: undefined },
    );
  },
});

/** Sends the invitation through Resend, in the same style as the sign-in code email. */
export const sendEmail = internalAction({
  args: { id: v.id("invitations") },
  handler: async (ctx, args) => {
    const row = await ctx.runQuery(internal.invitations.getForEmail, { id: args.id });
    if (!row || row.acceptedAt || row.cancelledAt) return;
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      await ctx.runMutation(internal.invitations.markEmailed, {
        id: args.id as Id<"invitations">,
        error: "Email is not set up (RESEND_API_KEY missing).",
      });
      return;
    }
    const from =
      process.env.AUTH_EMAIL_FROM ||
      "The Gathering & Co. <noreply@thegatheringandco.online>";
    const site = (process.env.SITE_URL || "").replace(/\/+$/, "");
    const roleLabel = ROLE_LABELS[row.role] ?? row.role;
    const signIn = site
      ? `${site}/auth?email=${encodeURIComponent(row.email)}`
      : "";

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [row.email],
        subject: "You're invited to The Gathering & Co. Knowledge Hub",
        html: inviteHtml({ name: row.name, roleLabel, invitedBy: row.invitedBy, signIn, site }),
        text: [
          row.name ? `Hello ${row.name},` : "Hello,",
          "",
          `${row.invitedBy} has invited you to The Gathering & Co. Knowledge Hub as ${roleLabel}.`,
          "",
          signIn
            ? `Sign in at ${signIn} with this email address. We'll email you a six-digit code; no password is needed.`
            : "Sign in to the Knowledge Hub with this email address. We'll email you a six-digit code; no password is needed.",
          "",
          "Start with the Onboarding pack once you're in.",
          "",
          "Good things happen when people come together.",
        ].join("\n"),
      }),
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const body = (await res.json()) as { message?: unknown };
        if (typeof body.message === "string") detail += `: ${body.message}`;
      } catch {
        // ignore
      }
      await ctx.runMutation(internal.invitations.markEmailed, { id: args.id, error: detail });
      return;
    }
    await ctx.runMutation(internal.invitations.markEmailed, { id: args.id });
  },
});

function esc(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function inviteHtml(p: { name?: string; roleLabel: string; invitedBy: string; signIn: string; site: string }) {
  const logo = p.site ? `${p.site}${holidayLogo("/brand/logo-horizontal-white-green.png")}` : "";
  const button = p.signIn
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td style="background:#1F3954"><a href="${esc(p.signIn)}" style="display:inline-block;padding:13px 22px;font:700 13px Montserrat,Arial,sans-serif;color:#FFFFFF;text-decoration:none">Sign in to the Knowledge Hub</a></td></tr></table>`
    : "";
  return `<!doctype html>
<html><body style="margin:0;background:#FAF6F0;font-family:Montserrat,Arial,sans-serif;color:#1B1411">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF6F0;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#FFFFFF;border:1px solid #EFE7DC">
<tr><td style="background:#1F3954;border-bottom:3px solid #33CC7A;padding:22px 28px">
${logo ? `<img src="${logo}" alt="The Gathering &amp; Co." height="40" style="display:block;height:40px;border:0">` : `<span style="font:700 18px Montserrat,Arial,sans-serif;color:#FFFFFF">The Gathering &amp; Co.</span>`}
</td></tr>
<tr><td style="padding:32px 28px 28px">
<p style="margin:0;font:800 11px Montserrat,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1A8F52">Knowledge Hub</p>
<h1 style="margin:8px 0 0;font:700 22px Montserrat,Arial,sans-serif;color:#1F3954">${p.name ? `Welcome, ${esc(p.name)}` : "You're invited"}</h1>
<p style="margin:12px 0 0;font:400 14px/22px Montserrat,Arial,sans-serif">${esc(p.invitedBy)} has invited you to The Gathering &amp; Co. Knowledge Hub as <b style="color:#1F3954">${esc(p.roleLabel)}</b>.</p>
<p style="margin:12px 0 0;font:400 14px/22px Montserrat,Arial,sans-serif">Sign in with this email address. We'll email you a six-digit code; no password is needed. Start with the Onboarding pack once you're in.</p>
${button}
</td></tr>
<tr><td style="background:#1F3954;border-top:3px solid #33CC7A;padding:14px 28px;font:400 11px Montserrat,Arial,sans-serif;color:#FAF6F0">Good things happen when <span style="color:#33CC7A">people come together.</span></td></tr>
</table></td></tr></table>
</body></html>`;
}
