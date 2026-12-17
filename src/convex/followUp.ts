/**
 * Follow-up on a member's progress: a leader sends a reminder. The member gets a Hub
 * notification and an email that points to My Workspace, so they can see what is open.
 */
import { v } from "convex/values";
import { internalAction, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { getViewer, logAudit } from "./access";
import { brandedEmail, sendEmail, siteUrl } from "./emails";

const TEAM_VIEWERS = ["admin", "ceo", "ops", "lead", "manager", "finance", "comms", "partnerships"];

export const remind = mutation({
  args: { userId: v.id("users"), note: v.optional(v.string()) },
  handler: async (ctx, { userId, note }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !TEAM_VIEWERS.includes(viewer.role)) {
      throw new Error("Only team leaders can send a progress reminder.");
    }
    const target = await ctx.db.get(userId);
    if (!target || target.accessRevoked || !target.role || target.role === "partner") {
      throw new Error("That member cannot receive a reminder.");
    }
    const now = Date.now();
    const text = (note ?? "").trim().slice(0, 300);
    const name = target.name ?? target.email ?? "there";
    const body = [
      `${viewer.name} asks you to check your progress in the Knowledge Hub and finish anything that is still open.`,
      "Open My Workspace to see your next steps: documents to sign, policies to acknowledge and onboarding items.",
      ...(text ? [`Note from ${viewer.name}: ${text}`] : []),
    ].join(" ");

    await ctx.db.insert("notifications", {
      title: `${viewer.name} sent you a progress reminder`.slice(0, 140),
      body: body.slice(0, 400),
      kind: "reminder",
      link: "/workspace",
      audienceUser: target._id,
      readBy: [],
      createdAt: now,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "progress.followup",
      targetType: "person",
      targetId: target.email ?? String(target._id),
      detail: text ? `Reminder sent: ${text}` : "Reminder sent",
    });
    if (target.email && !(target.emailMutes ?? []).includes("reminder")) {
      await ctx.scheduler.runAfter(0, internal.followUp.emailReminder, {
        toName: name,
        toEmail: target.email,
        senderName: viewer.name,
        senderId: viewer.userId,
        note: text || undefined,
      });
    }
    return { ok: true as const };
  },
});

export const emailReminder = internalAction({
  args: {
    toName: v.string(),
    toEmail: v.string(),
    senderName: v.string(),
    senderId: v.optional(v.id("users")),
    note: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    if (!a.toEmail) return;
    const site = siteUrl();
    const subject = `${a.senderName} sent you a progress reminder`;
    const paragraphs = [
      `Hello ${a.toName},`,
      `${a.senderName} asks you to check your progress in the Knowledge Hub and finish anything that is still open.`,
      ...(a.note ? [`Note from ${a.senderName}: ${a.note}`] : []),
      "Open My Workspace to see your next steps: documents to sign, policies to acknowledge and onboarding items.",
    ];
    const error = await sendEmail({
      to: a.toEmail,
      subject,
      html: brandedEmail({
        eyebrow: "Progress follow-up",
        heading: "A reminder from your team lead",
        paragraphs,
        button: { label: "Open My Workspace", url: `${site}/workspace` },
        footnote: "You received this because a team lead follows up on your Hub progress.",
      }),
      text: [...paragraphs, "", `${site}/workspace`].join("\n"),
    });
    await ctx.runMutation(internal.mailLog.record, {
      kind: "reminder",
      toName: a.toName,
      toEmail: a.toEmail,
      subject,
      sentBy: a.senderName,
      sentById: a.senderId,
      error: error ?? undefined,
      documents: [],
    });
  },
});
