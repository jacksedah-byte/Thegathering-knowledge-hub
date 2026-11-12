import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { canPublish, getViewer, logAudit } from "./access";
import { classificationValidator } from "./schema";
import { defined } from "./utils";

const FULL_ACCESS_ROLES = ["admin", "ceo", "ops", "lead", "manager", "partnerships"];

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return { items: [], canViewRegister: false };
    const canViewRegister = FULL_ACCESS_ROLES.includes(viewer.role);
    if (!canViewRegister) return { items: [], canViewRegister };
    const all = await ctx.db.query("contracts").collect();
    const now = Date.now();
    return {
      canViewRegister,
      items: all
        .sort((a, b) => (a.expiryDate ?? "9999").localeCompare(b.expiryDate ?? "9999"))
        .map((c) => {
          const expiry = c.expiryDate ? new Date(c.expiryDate).getTime() : null;
          const daysToExpiry =
            expiry === null ? null : Math.ceil((expiry - now) / 86_400_000);
          return {
            _id: c._id,
            title: c.title,
            ref: c.ref,
            type: c.type,
            counterparty: c.counterparty,
            projectName: c.projectName ?? null,
            owner: c.owner,
            startDate: c.startDate ?? null,
            expiryDate: c.expiryDate ?? null,
            renewalDate: c.renewalDate ?? null,
            value: c.value ?? null,
            currency: c.currency ?? null,
            paymentTerms: c.paymentTerms ?? null,
            deliverables: c.deliverables ?? null,
            signatureStatus: c.signatureStatus,
            status: c.status,
            classification: c.classification,
            demo: c.demo,
            notes: c.notes ?? null,
            daysToExpiry,
            expiringSoon: daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= 60,
            expired: daysToExpiry !== null && daysToExpiry < 0,
          };
        }),
    };
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    type: v.string(),
    counterparty: v.string(),
    projectName: v.optional(v.string()),
    owner: v.string(),
    startDate: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    renewalDate: v.optional(v.string()),
    value: v.optional(v.number()),
    currency: v.optional(v.string()),
    paymentTerms: v.optional(v.string()),
    deliverables: v.optional(v.string()),
    signatureStatus: v.string(),
    status: v.string(),
    classification: classificationValidator,
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !FULL_ACCESS_ROLES.includes(viewer.role)) {
      throw new Error("Your role does not permit contract register entries.");
    }
    if (!args.title.trim() || !args.counterparty.trim()) {
      throw new Error("An agreement title and counterparty are required.");
    }
    const count = (await ctx.db.query("contracts").collect()).length;
    const ref = `TGC-CON-${String(count + 1).padStart(3, "0")}`;
    const id = await ctx.db.insert(
      "contracts",
      defined({ ...args, ref, demo: false, updatedAt: Date.now() }),
    );
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "contract.created",
      targetType: "contract",
      targetId: ref,
      detail: `${args.title} · ${args.counterparty}`,
    });
    return { contractId: id, ref };
  },
});

export const updateStatus = mutation({
  args: {
    contractId: v.id("contracts"),
    status: v.optional(v.string()),
    signatureStatus: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canPublish(viewer.role)) {
      throw new Error("Your role does not permit contract updates.");
    }
    const contract = await ctx.db.get(args.contractId);
    if (!contract) throw new Error("Agreement not found.");
    await ctx.db.patch(args.contractId, {
      status: args.status ?? contract.status,
      signatureStatus: args.signatureStatus ?? contract.signatureStatus,
      updatedAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "contract.updated",
      targetType: "contract",
      targetId: contract.ref,
      detail: `${args.status ?? contract.status} · ${args.signatureStatus ?? contract.signatureStatus}`,
    });
    return { ok: true };
  },
});
