import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";

const PEOPLE_ROLES = ["admin", "ceo", "ops", "lead"];

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !PEOPLE_ROLES.includes(viewer.role)) {
      return { canView: false, items: [] };
    }
    const engagements = await ctx.db.query("engagements").collect();
    return {
      canView: true,
      items: engagements.sort((a, b) => a.startDate.localeCompare(b.startDate)),
    };
  },
});

export const create = mutation({
  args: {
    personName: v.string(),
    category: v.string(),
    projectName: v.string(),
    role: v.string(),
    reportingTo: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    scope: v.string(),
    agreementStatus: v.string(),
    accessLevel: v.string(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !PEOPLE_ROLES.includes(viewer.role)) {
      throw new Error("Your role does not permit people register entries.");
    }
    if (!args.personName.trim() || !args.scope.trim()) {
      throw new Error("A name and engagement scope are required.");
    }
    const id = await ctx.db.insert("engagements", {
      personName: args.personName.trim(),
      category: args.category,
      projectName: args.projectName,
      role: args.role,
      reportingTo: args.reportingTo,
      startDate: args.startDate,
      endDate: args.endDate,
      scope: args.scope.trim(),
      agreementStatus: args.agreementStatus,
      policyAcks: [],
      accessLevel: args.accessLevel,
      status: args.status,
      demo: false,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "engagement.created",
      targetType: "engagement",
      targetId: args.personName,
      detail: `${args.category} · ${args.projectName}`,
    });
    return { engagementId: id };
  },
});

export const updateStatus = mutation({
  args: {
    engagementId: v.id("engagements"),
    status: v.string(),
    agreementStatus: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !PEOPLE_ROLES.includes(viewer.role)) {
      throw new Error("Your role does not permit engagement updates.");
    }
    const engagement = await ctx.db.get(args.engagementId);
    if (!engagement) throw new Error("Engagement record not found.");
    await ctx.db.patch(args.engagementId, {
      status: args.status,
      agreementStatus: args.agreementStatus ?? engagement.agreementStatus,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "engagement.status_changed",
      targetType: "engagement",
      targetId: engagement.personName,
      detail: `${engagement.status} → ${args.status}`,
    });
    return { ok: true };
  },
});
