import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, isPrivileged, logAudit } from "./access";
import { defined } from "./utils";

const FUNDING_ROLES = ["admin", "ceo", "ops", "lead", "finance", "partnerships"];
const IP_ROLES = ["admin", "ceo", "ops", "lead", "manager", "comms", "partnerships"];
const FINANCE_ROLES = ["admin", "ceo", "ops", "lead", "manager", "finance"];
const BRAND_ROLES = [
  "admin",
  "ceo",
  "ops",
  "lead",
  "manager",
  "finance",
  "comms",
  "partnerships",
  "collaborator",
  "volunteer",
  "user",
  "member",
];

function canView(role: string, roles: string[]) {
  return roles.includes(role);
}

async function nextRef(
  ctx: Parameters<typeof logAudit>[0],
  table: "fundingOpportunities" | "ipAssets" | "brandAssets" | "financeRecords",
  prefix: string,
) {
  const rows = await ctx.db.query(table).collect();
  let n = rows.length + 1;
  for (let attempt = 0; attempt < 300; attempt++) {
    const ref = `${prefix}-${String(n).padStart(3, "0")}`;
    const existing = await ctx.db
      .query(table)
      .withIndex("by_ref", (q) => q.eq("ref", ref))
      .first();
    if (!existing) return ref;
    n++;
  }
  return `${prefix}-${Date.now()}`;
}

export const funding = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, FUNDING_ROLES)) {
      return { canView: false, items: [] };
    }
    const items = await ctx.db.query("fundingOpportunities").collect();
    return {
      canView: true,
      items: items.sort((a, b) => a.deadline.localeCompare(b.deadline)),
    };
  },
});

export const createFunding = mutation({
  args: {
    funder: v.string(),
    programme: v.string(),
    description: v.string(),
    eligibility: v.string(),
    amountRange: v.string(),
    geographicScope: v.string(),
    deadline: v.string(),
    requiredDocumentation: v.string(),
    status: v.string(),
    owner: v.string(),
    nextAction: v.string(),
    documentRefs: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, FUNDING_ROLES)) {
      throw new Error("Your role does not permit funding register entries.");
    }
    if (!args.funder.trim() || !args.programme.trim()) {
      throw new Error("A funder and programme are required.");
    }
    const ref = await nextRef(ctx, "fundingOpportunities", "FND");
    const now = Date.now();
    const id = await ctx.db.insert(
      "fundingOpportunities",
      defined({
        ref,
        funder: args.funder.trim(),
        programme: args.programme.trim(),
        description: args.description.trim(),
        eligibility: args.eligibility.trim(),
        amountRange: args.amountRange.trim() || "Not recorded",
        geographicScope: args.geographicScope.trim() || "Not specified",
        deadline: args.deadline,
        requiredDocumentation: args.requiredDocumentation.trim(),
        status: args.status,
        owner: args.owner.trim() || viewer.name,
        nextAction: args.nextAction.trim(),
        outcome: "No decision recorded",
        lessons: "",
        documentRefs: args.documentRefs,
        demo: false,
        createdAt: now,
        updatedAt: now,
      }),
    );
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "funding.created",
      targetType: "funding",
      targetId: ref,
      detail: `${args.funder} — ${args.programme}`,
    });
    return { id, ref };
  },
});

export const updateFunding = mutation({
  args: {
    id: v.id("fundingOpportunities"),
    status: v.string(),
    outcome: v.optional(v.string()),
    nextAction: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, FUNDING_ROLES)) {
      throw new Error("Your role does not permit funding register changes.");
    }
    const row = await ctx.db.get(args.id);
    if (!row) throw new Error("Funding record not found.");
    await ctx.db.patch(
      args.id,
      defined({
        status: args.status,
        outcome: args.outcome,
        nextAction: args.nextAction,
        updatedAt: Date.now(),
      }),
    );
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "funding.updated",
      targetType: "funding",
      targetId: row.ref,
      detail: `Status: ${args.status}`,
    });
    return { ok: true };
  },
});

export const ip = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, IP_ROLES)) {
      return { canView: false, items: [] };
    }
    const items = await ctx.db.query("ipAssets").collect();
    return {
      canView: true,
      items: items.sort((a, b) => b.createdAt - a.createdAt),
    };
  },
});

export const createIpAsset = mutation({
  args: {
    name: v.string(),
    assetType: v.string(),
    creator: v.string(),
    creationDate: v.string(),
    projectName: v.string(),
    ownership: v.string(),
    copyright: v.string(),
    licence: v.string(),
    usageRestrictions: v.string(),
    publicationStatus: v.string(),
    permissionStatus: v.string(),
    sourceFile: v.string(),
    finalFile: v.string(),
    documentRefs: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, IP_ROLES)) {
      throw new Error("Your role does not permit IP register entries.");
    }
    if (!args.name.trim()) throw new Error("An asset name is required.");
    const ref = await nextRef(ctx, "ipAssets", "IPA");
    const now = Date.now();
    const id = await ctx.db.insert(
      "ipAssets",
      defined({
        ref,
        name: args.name.trim(),
        assetType: args.assetType,
        creator: args.creator.trim() || "Not recorded",
        creationDate: args.creationDate,
        projectName: args.projectName.trim() || "Institutional",
        ownership: args.ownership.trim() || "To be confirmed",
        copyright: args.copyright.trim() || "Not recorded",
        licence: args.licence.trim() || "Not recorded",
        usageRestrictions: args.usageRestrictions.trim(),
        publicationStatus: args.publicationStatus,
        permissionStatus: args.permissionStatus,
        sourceFile: args.sourceFile.trim(),
        finalFile: args.finalFile.trim(),
        documentRefs: args.documentRefs,
        demo: false,
        createdAt: now,
        updatedAt: now,
      }),
    );
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "ip.created",
      targetType: "ip",
      targetId: ref,
      detail: args.name,
    });
    return { id, ref };
  },
});

export const updateIpAsset = mutation({
  args: {
    id: v.id("ipAssets"),
    publicationStatus: v.string(),
    permissionStatus: v.string(),
    usageRestrictions: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, IP_ROLES)) {
      throw new Error("Your role does not permit IP register changes.");
    }
    const row = await ctx.db.get(args.id);
    if (!row) throw new Error("Asset not found.");
    await ctx.db.patch(
      args.id,
      defined({
        publicationStatus: args.publicationStatus,
        permissionStatus: args.permissionStatus,
        usageRestrictions: args.usageRestrictions,
        updatedAt: Date.now(),
      }),
    );
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "ip.updated",
      targetType: "ip",
      targetId: row.ref,
      detail: `${args.publicationStatus} · ${args.permissionStatus}`,
    });
    return { ok: true };
  },
});

export const brand = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, BRAND_ROLES)) {
      return { canView: false, items: [] };
    }
    const items = await ctx.db.query("brandAssets").collect();
    return {
      canView: true,
      items: items.sort((a, b) => a.ref.localeCompare(b.ref)),
    };
  },
});

export const createBrandAsset = mutation({
  args: {
    name: v.string(),
    assetType: v.string(),
    format: v.string(),
    version: v.string(),
    status: v.string(),
    owner: v.string(),
    usageNotes: v.string(),
    documentRef: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "ops", "lead"].includes(viewer.role)) {
      throw new Error("Your role does not permit brand asset registration.");
    }
    if (!args.name.trim()) throw new Error("An asset name is required.");
    const ref = await nextRef(ctx, "brandAssets", "BRA");
    const now = Date.now();
    const id = await ctx.db.insert(
      "brandAssets",
      defined({
        ref,
        name: args.name.trim(),
        assetType: args.assetType,
        format: args.format,
        version: args.version,
        status: args.status,
        owner: args.owner.trim() || viewer.name,
        usageNotes: args.usageNotes.trim(),
        documentRef: args.documentRef,
        demo: false,
        createdAt: now,
        updatedAt: now,
      }),
    );
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "brand.created",
      targetType: "brand",
      targetId: ref,
      detail: args.name,
    });
    return { id, ref };
  },
});

export const updateBrandAsset = mutation({
  args: { id: v.id("brandAssets"), status: v.string() },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "ops", "lead"].includes(viewer.role)) {
      throw new Error("Your role does not permit brand asset changes.");
    }
    const row = await ctx.db.get(args.id);
    if (!row) throw new Error("Brand asset not found.");
    await ctx.db.patch(args.id, {
      status: args.status,
      updatedAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "brand.updated",
      targetType: "brand",
      targetId: row.ref,
      detail: `Status: ${args.status}`,
    });
    return { ok: true };
  },
});

export const finance = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, FINANCE_ROLES)) {
      return { canView: false, items: [] };
    }
    const items = await ctx.db.query("financeRecords").collect();
    return {
      canView: true,
      items: items.sort((a, b) => b.createdAt - a.createdAt),
    };
  },
});

export const createFinanceRecord = mutation({
  args: {
    projectName: v.string(),
    financialYear: v.string(),
    recordType: v.string(),
    counterparty: v.string(),
    amount: v.optional(v.number()),
    currency: v.string(),
    fundingSource: v.string(),
    budgetCategory: v.string(),
    paymentStatus: v.string(),
    approvalStatus: v.string(),
    responsible: v.string(),
    documentRef: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, FINANCE_ROLES)) {
      throw new Error("Your role does not permit financial register entries.");
    }
    if (!args.projectName.trim() || !args.recordType.trim()) {
      throw new Error("A project and record type are required.");
    }
    const ref = await nextRef(ctx, "financeRecords", "FNR");
    const now = Date.now();
    const id = await ctx.db.insert(
      "financeRecords",
      defined({
        ref,
        projectName: args.projectName.trim(),
        financialYear: args.financialYear.trim(),
        recordType: args.recordType.trim(),
        counterparty: args.counterparty.trim(),
        amount: args.amount,
        currency: args.currency,
        fundingSource: args.fundingSource.trim(),
        budgetCategory: args.budgetCategory.trim(),
        paymentStatus: args.paymentStatus,
        approvalStatus: args.approvalStatus,
        responsible: args.responsible.trim() || viewer.name,
        documentRef: args.documentRef,
        demo: false,
        createdAt: now,
        updatedAt: now,
      }),
    );
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "finance_record.created",
      targetType: "finance_record",
      targetId: ref,
      detail: `${args.recordType} — ${args.projectName}`,
    });
    return { id, ref };
  },
});

export const updateFinanceRecord = mutation({
  args: {
    id: v.id("financeRecords"),
    paymentStatus: v.string(),
    approvalStatus: v.string(),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canView(viewer.role, FINANCE_ROLES)) {
      throw new Error("Your role does not permit financial register changes.");
    }
    const row = await ctx.db.get(args.id);
    if (!row) throw new Error("Finance record not found.");
    await ctx.db.patch(args.id, {
      paymentStatus: args.paymentStatus,
      approvalStatus: args.approvalStatus,
      updatedAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "finance_record.updated",
      targetType: "finance_record",
      targetId: row.ref,
      detail: `${args.paymentStatus} · ${args.approvalStatus}`,
    });
    return { ok: true };
  },
});

/**
 * Compliance overview: who has acknowledged each published controlled document,
 * plus records whose scheduled review or retention date has passed.
 */
export const compliance = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !isPrivileged(viewer.role)) {
      return { canView: false, acknowledgements: [], retention: [] };
    }

    const docs = await ctx.db.query("documents").take(600);
    const members = (await ctx.db.query("users").take(200)).filter(
      (m) => !m.accessRevoked && !m.isAnonymous,
    );
    const acks = await ctx.db.query("acknowledgements").take(600);
    const now = Date.now();

    const acknowledgements = docs
      .filter((d) => d.requiresAck && d.status === "published")
      .map((d) => {
        const completed = new Set(
          acks
            .filter(
              (a) => a.documentId === d._id && a.version === d.version,
            )
            .map((a) => a.userId),
        );
        const outstanding = members.filter((m) => !completed.has(m._id));
        return {
          documentId: d._id,
          ref: d.ref,
          title: d.title,
          version: d.version,
          classification: d.classification,
          required: members.length,
          acknowledged: members.length - outstanding.length,
          outstanding: outstanding.map((m) => m.name ?? m.email ?? "Member"),
        };
      })
      .sort((a, b) => b.outstanding.length - a.outstanding.length);

    const retention = docs
      .filter((d) => !d.legalHold)
      .map((d) => {
        const reviewOverdue =
          d.status !== "archived" &&
          d.reviewDate &&
          new Date(d.reviewDate).getTime() < now;
        const disposalAt = d.archivedAt
          ? d.archivedAt + d.retentionYears * 365 * 86_400_000
          : null;
        const disposalDue =
          d.status === "archived" && disposalAt !== null && disposalAt <= now;
        if (!reviewOverdue && !disposalDue) return null;
        return {
          documentId: d._id,
          ref: d.ref,
          title: d.title,
          status: d.status,
          classification: d.classification,
          retentionCategory: d.retentionCategory,
          retentionYears: d.retentionYears,
          reviewDate: d.reviewDate ?? null,
          disposalEligibleAt: disposalAt
            ? new Date(disposalAt).toISOString().slice(0, 10)
            : null,
          reason: reviewOverdue
            ? "Scheduled review overdue"
            : "Retention period elapsed — disposal review required",
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort((a, b) => a.ref.localeCompare(b.ref));

    return { canView: true, acknowledgements, retention };
  },
});
