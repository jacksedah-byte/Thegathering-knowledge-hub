import { mayDownload } from "./downloads";
import { v } from "convex/values";
import { afterPublishing } from "./tgcEvents";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import {
  canContribute,
  canCreateAt,
  canDeleteDocument,
  canEditDocument,
  canPublish,
  canReadDocument,
  canReview,
  getViewer,
  grantLive,
  isPrivileged,
  logAudit,
  onboardingBlocks,
  type Viewer,
} from "./access";
import { classificationValidator, documentStatusValidator } from "./schema";
import { defined } from "./utils";
import { departmentNames } from "./departments";

const CATEGORY_PREFIX: Record<string, string> = {
  governance: "GOV",
  policies: "POL",
  operations: "OPS",
  contracts: "CON",
  finance: "FIN",
  events: "EVT",
  partnerships: "PAR",
  people: "PPL",
  communications: "COM",
  ip: "IP",
  templates: "TPL",
  onboarding: "PACK",
};

const RETENTION_DEFAULT: Record<string, { category: string; years: number }> = {
  governance: { category: "Governance records", years: 10 },
  policies: { category: "Governance records", years: 10 },
  operations: { category: "Administrative records", years: 5 },
  contracts: { category: "Legal records", years: 7 },
  finance: { category: "Financial records", years: 7 },
  events: { category: "Project records", years: 7 },
  partnerships: { category: "Partnership records", years: 7 },
  people: { category: "Personnel records", years: 7 },
  communications: { category: "Communications records", years: 5 },
  ip: { category: "Intellectual property records", years: 10 },
  templates: { category: "Administrative records", years: 5 },
  onboarding: { category: "Governance records", years: 10 },
};

const MAX_FILES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "csv",
  "txt",
  "md",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "svg",
];

async function requireViewer(ctx: QueryCtx | MutationCtx): Promise<Viewer> {
  const viewer = await getViewer(ctx);
  if (!viewer) throw new Error("Sign in to access the institutional repository.");
  return viewer;
}

function isTodayPast(date?: string) {
  if (!date) return false;
  return new Date(date).getTime() < Date.now();
}

async function notify(
  ctx: MutationCtx,
  input: {
    title: string;
    body: string;
    kind: string;
    link?: string;
    audienceRole?: string;
  },
) {
  await ctx.db.insert(
    "notifications",
    defined({ ...input, readBy: [], createdAt: Date.now() }),
  );
}

async function buildRef(ctx: MutationCtx, category: string) {
  const prefix = CATEGORY_PREFIX[category] ?? "GEN";
  const inCategory = await ctx.db
    .query("documents")
    .withIndex("by_category", (q) => q.eq("category", category))
    .collect();
  let n = inCategory.length + 1;
  for (let attempt = 0; attempt < 400; attempt++) {
    const candidate = `TGC-${prefix}-${String(n).padStart(3, "0")}`;
    const existing = await ctx.db
      .query("documents")
      .withIndex("by_ref", (q) => q.eq("ref", candidate))
      .first();
    if (!existing) return candidate;
    n++;
  }
  return `TGC-${prefix}-${Date.now().toString().slice(-5)}`;
}

function nextVersion(current: string, bump: "minor" | "major") {
  const [majorRaw, minorRaw] = current.split(".");
  const major = Number.parseInt(majorRaw, 10) || 0;
  const minor = Number.parseInt(minorRaw ?? "0", 10) || 0;
  return bump === "major" ? `${major + 1}.0` : `${major}.${minor + 1}`;
}

const itemShape = (doc: {
  _id: Id<"documents">;
  title: string;
  ref: string;
  category: string;
  subcategory?: string;
  description: string;
  status: string;
  classification: string;
  version: string;
  owner: string;
  department: string;
  projectName?: string;
  projectId?: Id<"projects">;
  tags: string[];
  requiresAck: boolean;
  demo: boolean;
  fileFormat: string;
  fileSize?: number;
  reviewDate?: string;
  archivedAt?: number;
  lastModifiedAt: number;
  publishedAt?: number;
  legalHold?: boolean;
  accessRoles?: string[];
  accessUsers?: Id<"users">[];
  accessDepartments?: string[];
  folder?: string;
  sourcePath?: string;
}) => ({
  _id: doc._id,
  title: doc.title,
  ref: doc.ref,
  category: doc.category,
  subcategory: doc.subcategory ?? null,
  description: doc.description,
  status: doc.status,
  classification: doc.classification,
  version: doc.version,
  owner: doc.owner,
  department: doc.department,
  projectName: doc.projectName ?? null,
  projectId: doc.projectId ?? null,
  tags: doc.tags,
  requiresAck: doc.requiresAck,
  demo: doc.demo,
  fileFormat: doc.fileFormat,
  fileSize: doc.fileSize ?? null,
  reviewDate: doc.reviewDate ?? null,
  archivedAt: doc.archivedAt ?? null,
  lastModifiedAt: doc.lastModifiedAt,
  publishedAt: doc.publishedAt ?? null,
  legalHold: doc.legalHold ?? false,
  accessRoles: doc.accessRoles ?? [],
  folder: doc.folder ?? null,
  sourcePath: doc.sourcePath ?? null,
  shared: (doc.accessRoles?.length ?? 0) + (doc.accessUsers?.length ?? 0) + (doc.accessDepartments?.length ?? 0) > 0,
});

export const list = query({
  args: {
    q: v.optional(v.string()),
    category: v.optional(v.string()),
    status: v.optional(v.string()),
    classification: v.optional(v.string()),
    owner: v.optional(v.string()),
    projectId: v.optional(v.id("projects")),
    view: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    // Newest first, so recent imports always appear.
    const all = await ctx.db.query("documents").withIndex("by_last_modified").order("desc").take(800);
    const limit = Math.min(args.limit ?? 200, 800);
    const search = (args.q ?? "").trim().toLowerCase();

    const filtered = all.filter((doc) => {
      if (!canReadDocument(viewer, doc, viewer.policy)) return false;
      if (onboardingBlocks(viewer, doc)) return false;
      const archived = doc.status === "archived";
      if (args.view === "archived" && !archived) return false;
      if (
        args.view !== "archived" &&
        archived &&
        args.status !== "archived" &&
        !search
      ) {
        return false;
      }
      if (args.view === "policies" && doc.category !== "policies") return false;
      if (args.view === "mine") {
        const mine =
          doc.createdBy === viewer.userId || doc.owner === viewer.name;
        if (!mine) return false;
      }
      if (args.category && doc.category !== args.category) return false;
      if (args.status && doc.status !== args.status) return false;
      if (args.classification && doc.classification !== args.classification)
        return false;
      if (args.owner && doc.owner !== args.owner) return false;
      if (args.projectId && doc.projectId !== args.projectId) return false;
      if (search) {
        const haystack = [
          doc.title,
          doc.ref,
          doc.description,
          doc.content ?? "",
          doc.fileText ?? "",
          doc.owner,
          doc.projectName ?? "",
          doc.subcategory ?? "",
          doc.tags.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => b.lastModifiedAt - a.lastModifiedAt);
    return filtered.slice(0, limit).map(itemShape);
  },
});

export const facets = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") {
      return { owners: [], projects: [] };
    }
    const docs = await ctx.db.query("documents").take(600);
    const visible = docs.filter(
      (d) => canReadDocument(viewer, d, viewer.policy) && !onboardingBlocks(viewer, d),
    );
    const projects = await ctx.db.query("projects").collect();
    return {
      owners: Array.from(new Set(visible.map((d) => d.owner))).sort((a, b) =>
        a.localeCompare(b),
      ),
      projects: projects
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => ({ _id: p._id, name: p.name })),
    };
  },
});

export const get = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const doc = await ctx.db.get(args.documentId);
    if (!doc) return null;
    if (!canReadDocument(viewer, doc, viewer.policy)) return null;
    if (onboardingBlocks(viewer, doc)) return null;

    const versions = await ctx.db
      .query("documentVersions")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .collect();
    const approvals = await ctx.db
      .query("approvals")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .collect();
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .collect();
    const acks = await ctx.db
      .query("acknowledgements")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .collect();
    const request = await ctx.db
      .query("accessRequests")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();

    const myAck = acks
      .filter((a) => a.userId === viewer.userId)
      .sort((a, b) => b.acknowledgedAt - a.acknowledgedAt)[0];

    const currentApproval =
      approvals
        .filter(
          (a) => a.decision === "approved" && a.version === doc.version,
        )
        .sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;

    const relatedDocs = await ctx.db.query("documents").take(400);
    const related = relatedDocs
      .filter((d) => {
        if (d._id === doc._id) return false;
        if (!canReadDocument(viewer, d, viewer.policy)) return false;
        if (d.status === "archived") return false;
        const byRef = (doc.relatedRefs ?? []).includes(d.ref);
        const sameProject = doc.projectId && d.projectId === doc.projectId;
        const sameCategory =
          d.category === doc.category && d.subcategory === doc.subcategory;
        return byRef || sameProject || sameCategory;
      })
      .slice(0, 5)
      .map(itemShape);

    const mineRequest = request.some(
      (r) => r.documentId === doc._id && r.userId === viewer.userId,
    );

    const canEdit =
      canEditDocument(viewer, doc, viewer.policy, viewer.userId) &&
      (isPrivileged(viewer.role) ||
        doc.status === "draft" ||
        doc.status === "revision_requested");
    const canDelete = canDeleteDocument(viewer.role, doc, viewer.policy) && !doc.legalHold;

    return {
      doc: {
        ...itemShape(doc),
        content: doc.content ?? "",
        approvedBy: doc.approvedBy ?? null,
        approvedAt: doc.approvedAt ?? null,
        createdBy: doc.createdBy ?? null,
        lastModifiedBy: doc.lastModifiedBy,
        retentionCategory: doc.retentionCategory,
        retentionYears: doc.retentionYears,
        relatedRefs: doc.relatedRefs ?? [],
        fileName: doc.fileName ?? null,
        hasFile: Boolean(doc.storageId),
        files: doc.files ?? [],
        accessRoles: doc.accessRoles ?? [],
        approvalAuthority: doc.approvalAuthority ?? null,
        approvalChain: doc.approvalChain ?? [],
        effectiveDate: doc.effectiveDate ?? null,
        editRestricted: doc.editRestricted ?? false,
        currentFile: doc.currentFile
          ? { url: await ctx.storage.getUrl(doc.currentFile.storageId), version: doc.currentFile.version, generatedAt: doc.currentFile.generatedAt }
          : null,
        editors: viewer.role === "admin" || viewer.role === "ceo"
          ? await Promise.all((doc.editors ?? []).map(async (id) => {
              const u = await ctx.db.get(id);
              return { _id: id, name: u?.name || u?.email || "Member" };
            }))
          : [],
      },
      versions: versions
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((vRow) => ({
          _id: vRow._id,
          version: vRow.version,
          notes: vRow.notes,
          changedBy: vRow.changedBy,
          createdAt: vRow.createdAt,
          status: vRow.status ?? null,
        })),
      approvals: approvals
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((a) => ({
          _id: a._id,
          reviewer: a.reviewer,
          decision: a.decision,
          comments: a.comments ?? "",
          version: a.version,
          createdAt: a.createdAt,
        })),
      comments: comments
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((c) => ({
          _id: c._id,
          author: c.author,
          body: c.body,
          createdAt: c.createdAt,
        })),
      approval: currentApproval
        ? {
            reviewer: currentApproval.reviewer,
            createdAt: currentApproval.createdAt,
            version: currentApproval.version,
          }
        : null,
      acknowledgements: {
        count: new Set(acks.map((a) => a.userId)).size,
        mine: myAck
          ? { version: myAck.version, acknowledgedAt: myAck.acknowledgedAt }
          : null,
        current: Boolean(myAck && myAck.version === doc.version),
      },
      related,
      requestPending: mineRequest,
      permissions: {
        canEdit,
        canReview: canReview(viewer.role),
        canPublish: canPublish(viewer.role) && doc.status === "approved",
        canArchive: canPublish(viewer.role),
        canRestore: isPrivileged(viewer.role),
        canDelete,
        canSendForSignature: canEditDocument(viewer, doc, viewer.policy, viewer.userId),
      },
      viewer: { role: viewer.role, name: viewer.name },
    };
  },
});

export const versionContent = query({
  args: { versionId: v.id("documentVersions") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const version = await ctx.db.get(args.versionId);
    if (!version) return null;
    const doc = await ctx.db.get(version.documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) return null;
    return {
      content: version.content ?? "",
      version: version.version,
      notes: version.notes,
      changedBy: version.changedBy,
      createdAt: version.createdAt,
    };
  },
});

/** Log a document open, and record any denied attempt in the audit trail. */
export const recordAccessAttempt = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return { ok: false };
    const doc = await ctx.db.get(args.documentId);
    if (!doc) return { ok: false };
    if (!canReadDocument(viewer, doc, viewer.policy)) {
      await logAudit(ctx, {
        actor: viewer.name,
        actorId: viewer.userId,
        action: "access.denied",
        targetType: "document",
        targetId: doc.ref,
        detail: `Denied read attempt on a ${doc.classification} record.`,
      });
      return { ok: false };
    }
    if (doc.classification !== "internal") {
      await logAudit(ctx, {
        actor: viewer.name,
        actorId: viewer.userId,
        action: "document.viewed",
        targetType: "document",
        targetId: doc.ref,
        detail: doc.title,
      });
    }
    return { ok: true };
  },
});

export const stats = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const docs = await ctx.db.query("documents").take(600);
    const visible = docs.filter(
      (d) => canReadDocument(viewer, d, viewer.policy) && !onboardingBlocks(viewer, d),
    );
    const acks = await ctx.db
      .query("acknowledgements")
      .withIndex("by_user", (q) => q.eq("userId", viewer.userId))
      .collect();
    const contracts = await ctx.db.query("contracts").take(200);

    const published = visible.filter((d) => d.status === "published");
    const awaiting = visible.filter((d) =>
      ["submitted", "under_review"].includes(d.status),
    );
    const activePolicies = visible.filter(
      (d) => d.category === "policies" && d.status === "published",
    );
    const pendingAcks = published.filter(
      (d) =>
        d.requiresAck &&
        !acks.some((a) => a.documentId === d._id && a.version === d.version),
    );
    const attention = visible.filter(
      (d) =>
        d.status !== "archived" &&
        (isTodayPast(d.reviewDate) || d.status === "revision_requested"),
    );
    const now = Date.now();
    const expiring = contracts.filter((c) => {
      if (!c.expiryDate) return false;
      const t = new Date(c.expiryDate).getTime();
      return t >= now && t <= now + 90 * 86_400_000;
    });

    const canSeeContracts = ["admin", "ceo", "ops", "lead", "manager", "partnerships"].includes(
      viewer.role,
    );

    return {
      total: visible.length,
      published: published.length,
      awaitingApproval: awaiting.length,
      archived: visible.filter((d) => d.status === "archived").length,
      activePolicies: activePolicies.length,
      pendingAcknowledgements: pendingAcks.length,
      expiringContracts: canSeeContracts ? expiring.length : 0,
      attention: attention.length,
      recent: visible.filter(
        (d) => now - d.lastModifiedAt < 14 * 86_400_000,
      ).length,
      reviewTasks:
        canReview(viewer.role) || isPrivileged(viewer.role)
          ? awaiting.length
          : 0,
      retentionHolds: visible.filter((d) => d.legalHold).length,
    };
  },
});

/**
 * Records that are past their review date or untouched for a year. An officer
 * works through this list so old material is refreshed, not left to age.
 */
export const needsRefresh = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "ops"].includes(viewer.role)) return [];
    const now = Date.now();
    const docs = await ctx.db.query("documents").take(800);
    return docs
      .filter((d) => d.status !== "archived" && canReadDocument(viewer, d, viewer.policy))
      .map((d) => ({
        _id: d._id,
        ref: d.ref,
        title: d.title,
        category: d.category,
        owner: d.owner,
        department: d.department ?? "",
        version: d.version,
        lastModifiedAt: d.lastModifiedAt,
        reviewDate: d.reviewDate ?? null,
        overdueDays: d.reviewDate
          ? Math.round((now - new Date(d.reviewDate).getTime()) / 86_400_000)
          : null,
        idleDays: Math.round((now - d.lastModifiedAt) / 86_400_000),
      }))
      .filter((d) => (d.overdueDays !== null && d.overdueDays > 0) || d.idleDays > 400)
      .sort((a, b) => (b.overdueDays ?? 0) - (a.overdueDays ?? 0) || b.idleDays - a.idleDays)
      .slice(0, 12);
  },
});

/** Put a record on the officer's own list for a content refresh. */
export const requestRefresh = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "ops"].includes(viewer.role)) {
      throw new Error("Only an administrator or operations lead can ask for a refresh.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("This record no longer exists.");
    await ctx.db.insert("notifications", {
      title: `Refresh this record: ${doc.title}`,
      body: `${doc.ref} is old. Open it, compare it with the newest records, and publish a new version.`,
      kind: "reminder",
      link: `/documents/${doc._id}`,
      audienceRole: "admin",
      readBy: [],
      createdAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.refresh_requested",
      targetType: "document",
      targetId: doc.ref,
    });
    return { ok: true };
  },
});

/** Counts for the progress charts on the dashboard. Only records this person may read. */
export const overview = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const docs = (await ctx.db.query("documents").take(800)).filter(
      (d) => canReadDocument(viewer, d, viewer.policy) && !onboardingBlocks(viewer, d),
    );
    const live = docs.filter((d) => d.status !== "archived");
    const now = Date.now();

    const statusOrder = ["published", "approved", "under_review", "submitted", "draft", "revision_requested"];
    const byStatus = statusOrder
      .map((key) => ({ key, count: docs.filter((d) => d.status === key).length }))
      .filter((row) => row.count > 0);

    const categoryCounts = new Map<string, number>();
    for (const d of live) categoryCounts.set(d.category, (categoryCounts.get(d.category) ?? 0) + 1);
    const byCategory = [...categoryCounts.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const weeks = Array.from({ length: 8 }, (_, index) => {
      const end = now - index * 7 * 86_400_000;
      const start = end - 7 * 86_400_000;
      return {
        label: new Date(start).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        count: docs.filter((d) => d.lastModifiedAt > start && d.lastModifiedAt <= end).length,
      };
    }).reverse();

    return {
      total: live.length,
      byStatus,
      byCategory,
      weeks,
      dueReview: live.filter((d) => d.reviewDate && new Date(d.reviewDate).getTime() < now).length,
      olderThanAYear: live.filter((d) => now - d.lastModifiedAt > 365 * 86_400_000).length,
      recent: live.filter((d) => now - d.lastModifiedAt < 7 * 86_400_000).length,
    };
  },
});

export const recent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const docs = await ctx.db.query("documents").take(600);
    return docs
      .filter((d) => canReadDocument(viewer, d, viewer.policy) && d.status !== "archived")
      .sort((a, b) => b.lastModifiedAt - a.lastModifiedAt)
      .slice(0, args.limit ?? 6)
      .map(itemShape);
  },
});

export const myTasks = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const docs = await ctx.db.query("documents").take(600);
    const visible = docs.filter(
      (d) => canReadDocument(viewer, d, viewer.policy) && !onboardingBlocks(viewer, d),
    );
    const acks = await ctx.db
      .query("acknowledgements")
      .withIndex("by_user", (q) => q.eq("userId", viewer.userId))
      .collect();
    const contracts = await ctx.db.query("contracts").take(200);
    const now = Date.now();

    const tasks: {
      kind: string;
      title: string;
      meta: string;
      link: string;
      priority: number;
    }[] = [];

    if (canReview(viewer.role) || isPrivileged(viewer.role)) {
      visible
        .filter((d) => ["submitted", "under_review"].includes(d.status))
        .forEach((d) =>
          tasks.push({
            kind: "Review",
            title: `Review: ${d.title}`,
            meta: `${d.ref} · v${d.version} · submitted by ${d.lastModifiedBy}`,
            link: `/documents/${d._id}`,
            priority: 1,
          }),
        );
    }

    visible
      .filter(
        (d) =>
          d.requiresAck &&
          d.status === "published" &&
          !acks.some(
            (a) => a.documentId === d._id && a.version === d.version,
          ),
      )
      .forEach((d) =>
        tasks.push({
          kind: "Acknowledge",
          title: `Acknowledge: ${d.title}`,
          meta: `${d.ref} · version ${d.version} requires acknowledgement`,
          link: `/documents/${d._id}`,
          priority: 2,
        }),
      );

    if (["admin", "ceo", "ops", "lead", "manager", "partnerships"].includes(viewer.role)) {
      contracts
        .filter((c) => {
          if (!c.expiryDate) return false;
          const t = new Date(c.expiryDate).getTime();
          return t >= now && t <= now + 60 * 86_400_000;
        })
        .forEach((c) =>
          tasks.push({
            kind: "Contract",
            title: `Expiring: ${c.title}`,
            meta: `${c.ref} · ${c.counterparty} · expires ${c.expiryDate}`,
            link: "/contracts",
            priority: 3,
          }),
        );
    }

    visible
      .filter(
        (d) =>
          ["draft", "revision_requested"].includes(d.status) &&
          (d.createdBy === viewer.userId || d.owner === viewer.name),
      )
      .forEach((d) =>
        tasks.push({
          kind: "Draft",
          title: `Continue: ${d.title}`,
          meta: `${d.ref} · v${d.version} · ${d.status.replace("_", " ")}`,
          link: `/documents/${d._id}`,
          priority: 4,
        }),
      );

    return tasks.sort((a, b) => a.priority - b.priority).slice(0, 12);
  },
});

export const activity = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    if (
      ["admin", "ceo", "ops", "lead"].includes(viewer.role)
    ) {
      const logs = await ctx.db
        .query("auditLogs")
        .withIndex("by_created")
        .order("desc")
        .take(14);
      return logs.map((l) => ({
        _id: l._id,
        action: l.action,
        actor: l.actor,
        detail: l.detail ?? "",
        targetId: l.targetId ?? "",
        createdAt: l.createdAt,
        type: "audit" as const,
      }));
    }
    const docs = await ctx.db.query("documents").take(600);
    return docs
      .filter((d) => canReadDocument(viewer, d, viewer.policy))
      .sort((a, b) => b.lastModifiedAt - a.lastModifiedAt)
      .slice(0, 10)
      .map((d) => ({
        _id: d._id,
        action:
          d.status === "published" ? "document.published" : "document.updated",
        actor: d.lastModifiedBy,
        detail: d.title,
        targetId: d.ref,
        createdAt: d.lastModifiedAt,
        type: "document" as const,
      }));
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    category: v.string(),
    subcategory: v.optional(v.string()),
    description: v.string(),
    content: v.optional(v.string()),
    classification: classificationValidator,
    requiresAck: v.boolean(),
    tags: v.array(v.string()),
    projectId: v.optional(v.id("projects")),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!canCreateAt(viewer.role, args.classification, viewer.policy)) {
      throw new Error(`Your role cannot create ${args.classification} documents.`);
    }
    if (!args.title.trim() || !args.description.trim()) {
      throw new Error("A title and description are required.");
    }
    const now = Date.now();
    const ref = await buildRef(ctx, args.category);
    const submittedContent = (args.content ?? "").trim();
    const cleanContent =
      ["policies", "operations"].includes(args.category) &&
      submittedContent &&
      !submittedContent.includes("DRAFT | PENDING MANAGEMENT APPROVAL")
        ? "> **DRAFT | PENDING MANAGEMENT APPROVAL**\n\n" + submittedContent
        : submittedContent;
    const retention =
      RETENTION_DEFAULT[args.category] ?? {
        category: "Administrative records",
        years: 5,
      };
    const project = args.projectId ? await ctx.db.get(args.projectId) : null;

    const id = await ctx.db.insert("documents", defined({
      title: args.title.trim(),
      ref,
      category: args.category,
      subcategory: args.subcategory,
      description: args.description.trim(),
      content: cleanContent,
      owner: viewer.name,
      department: viewer.department || "Project team",
      projectId: args.projectId,
      projectName: project?.name,
      status: "draft",
      classification: args.classification,
      retentionCategory: retention.category,
      retentionYears: retention.years,
      version: "0.1",
      fileFormat: "Rich text",
      tags: args.tags,
      requiresAck: args.requiresAck,
      createdBy: viewer.userId,
      lastModifiedBy: viewer.name,
      lastModifiedAt: now,
      demo: false,
    }));

    await ctx.db.insert("documentVersions", {
      documentId: id,
      version: "0.1",
      notes: "Initial draft created in the Knowledge Hub.",
      content: cleanContent,
      changedBy: viewer.name,
      createdAt: now,
      status: "draft",
    });

    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.created",
      targetType: "document",
      targetId: ref,
      detail: args.title,
    });

    return { documentId: id, ref };
  },
});

export const createFromTemplate = mutation({
  args: { templateId: v.id("templates"), title: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!canCreateAt(viewer.role, "internal", viewer.policy)) {
      throw new Error("Your role does not permit creating documents.");
    }
    const template = await ctx.db.get(args.templateId);
    if (!template) throw new Error("Template not found.");
    const now = Date.now();
    const ref = await buildRef(ctx, "templates");
    const title = args.title?.trim() || `${template.title} — Draft`;
    const id = await ctx.db.insert("documents", defined({
      title,
      ref,
      category: "templates",
      subcategory: template.category,
      description: template.description,
      content: template.body,
      owner: viewer.name,
      department: viewer.department || "Project team",
      status: "draft",
      classification: "internal",
      retentionCategory: "Administrative records",
      retentionYears: 5,
      version: "0.1",
      fileFormat: template.format,
      tags: ["generated", "template", template.category.toLowerCase()],
      requiresAck: false,
      createdBy: viewer.userId,
      lastModifiedBy: viewer.name,
      lastModifiedAt: now,
      demo: false,
    }));
    await ctx.db.insert("documentVersions", {
      documentId: id,
      version: "0.1",
      notes: `Generated from the ${template.title} template.`,
      content: template.body,
      changedBy: viewer.name,
      createdAt: now,
      status: "draft",
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.generated",
      targetType: "document",
      targetId: ref,
      detail: `${template.title} → ${title}`,
    });
    return { documentId: id, ref };
  },
});

export const saveRevision = mutation({
  args: {
    documentId: v.id("documents"),
    content: v.string(),
    notes: v.string(),
    bump: v.union(v.literal("minor"), v.literal("major")),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    classification: v.optional(classificationValidator),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (!canReadDocument(viewer, doc, viewer.policy)) {
      throw new Error("You do not have access to this record.");
    }
    const editable =
      isPrivileged(viewer.role) ||
      ["draft", "revision_requested"].includes(doc.status);
    if (!editable) {
      throw new Error(
        "This record is under review or approved. A revision must be authorised by a records administrator.",
      );
    }
    if (!canEditDocument(viewer, doc, viewer.policy, viewer.userId)) {
      throw new Error("Your role cannot edit documents at this access level.");
    }
    if (!args.notes.trim()) {
      throw new Error("Revision notes are required for a new version.");
    }
    const now = Date.now();
    const version = nextVersion(doc.version, args.bump);
    await ctx.db.patch(args.documentId, {
      content: args.content,
      version,
      status: "draft",
      title: args.title?.trim() || doc.title,
      description: args.description?.trim() || doc.description,
      classification: args.classification ?? doc.classification,
      tags: args.tags ?? doc.tags,
      lastModifiedBy: viewer.name,
      lastModifiedAt: now,
    });
    await ctx.db.insert("documentVersions", {
      documentId: args.documentId,
      version,
      notes: args.notes.trim(),
      content: args.content,
      changedBy: viewer.name,
      createdAt: now,
      status: "draft",
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.revised",
      targetType: "document",
      targetId: doc.ref,
      detail: `New version ${version}: ${args.notes.trim()}`,
    });
    return { version };
  },
});

export const submit = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (!canEditDocument(viewer, doc, viewer.policy, viewer.userId)) {
      throw new Error("Your role cannot edit documents at this access level.");
    }
    if (!["draft", "revision_requested"].includes(doc.status)) {
      throw new Error("Only a draft or revised document can be submitted.");
    }
    await ctx.db.patch(args.documentId, {
      status: "submitted",
      lastModifiedAt: Date.now(),
      lastModifiedBy: viewer.name,
      ...(doc.approvalChain?.length
        ? { approvalChain: doc.approvalChain.map((c) => ({ ...c, status: "pending" as const, at: undefined, note: undefined })) }
        : {}),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.submitted",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version}`,
    });
    await notify(ctx, {
      title: "Document submitted for review",
      body: `${doc.title} (${doc.ref}) was submitted by ${viewer.name}.`,
      kind: "review",
      link: `/documents/${args.documentId}`,
      audienceRole: "ops",
    });
    return { ok: true };
  },
});

export const decide = mutation({
  args: {
    documentId: v.id("documents"),
    decision: v.union(
      v.literal("approved"),
      v.literal("revision_requested"),
      v.literal("rejected"),
    ),
    comments: v.string(),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!canReview(viewer.role)) {
      throw new Error("Your role does not permit approval decisions.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (!canReadDocument(viewer, doc, viewer.policy)) {
      throw new Error("You do not have access to this record.");
    }
    if (!["submitted", "under_review"].includes(doc.status)) {
      throw new Error("This record is not awaiting a review decision.");
    }
    if (!args.comments.trim()) {
      throw new Error("Record a decision note before confirming.");
    }
    const now = Date.now();
    const nextStatus =
      args.decision === "approved"
        ? "approved"
        : args.decision === "rejected"
          ? "draft"
          : "revision_requested";

    // Multi-step approval: each person on the chain approves in turn.
    let waitingOn: string | null = null;
    let chain = doc.approvalChain;
    if (chain?.length) {
      if (args.decision === "approved") {
        const step = chain.findIndex((c) => c.userId === viewer.userId);
        if (step < 0) throw new Error("You are not on this record's approval steps.");
        if (chain.slice(0, step).some((c) => c.status !== "approved")) {
          throw new Error(`Waiting for ${chain.filter((c, i) => i < step && c.status !== "approved").map((c) => c.name).join(", ")} first.`);
        }
        chain = chain.map((c, i) => (i === step ? { ...c, status: "approved" as const, at: now, note: args.comments.trim() } : c));
        const next = chain.find((c) => c.status !== "approved");
        waitingOn = next ? next.name : null;
      } else {
        chain = chain.map((c) => (c.status === "approved" ? { ...c, status: "pending" as const, at: undefined, note: undefined } : c));
      }
      await ctx.db.patch(args.documentId, { approvalChain: chain });
    }
    const finalApproved = args.decision === "approved" && !waitingOn;

    await ctx.db.patch(
      args.documentId,
      defined({
        status: finalApproved ? nextStatus : args.decision === "approved" ? "under_review" : nextStatus,
        approvedBy: finalApproved ? viewer.name : doc.approvedBy,
        approvedAt: finalApproved ? now : doc.approvedAt,
        lastModifiedAt: now,
        lastModifiedBy: viewer.name,
      }),
    );
    if (finalApproved) await ctx.scheduler.runAfter(0, internal.docGenNode.regenerate, { documentId: args.documentId });
    await ctx.db.insert("approvals", {
      documentId: args.documentId,
      reviewer: viewer.name,
      reviewerId: viewer.userId,
      decision: args.decision,
      comments: args.comments.trim(),
      version: doc.version,
      createdAt: now,
    });
    if (waitingOn) {
      const nextStep = chain?.find((c) => c.status !== "approved");
      if (nextStep) {
        await ctx.db.insert("notifications", {
          title: `Waiting for your approval: ${doc.title}`.slice(0, 120),
          body: `${viewer.name} approved step. Next step: you. ${doc.ref} v${doc.version}.`,
          kind: "approval",
          link: `/documents/${args.documentId}`,
          audienceUser: nextStep.userId,
          readBy: [],
          createdAt: now,
        });
      }
    }
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: `approval.${args.decision}`,
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version}: ${args.comments.trim()}${waitingOn ? ` (next: ${waitingOn})` : ""}`,
    });
    await notify(ctx, {
      title:
        args.decision === "approved"
          ? finalApproved
            ? "Document approved"
            : `Approval step done — waiting for ${waitingOn}`
          : args.decision === "rejected"
            ? "Document rejected"
            : "Revision requested",
      body: `${doc.title} (${doc.ref}) v${doc.version} — ${viewer.name}.`,
      kind: "approval",
      link: `/documents/${args.documentId}`,
      audienceRole: "ops",
    });
    return { ok: true, waitingOn };
  },
});

export const publish = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!canPublish(viewer.role)) {
      throw new Error("Your role does not permit publication.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (doc.status !== "approved") {
      throw new Error(
        "The record must be approved before publication. Record a review decision first.",
      );
    }
    const now = Date.now();
    await ctx.scheduler.runAfter(0, internal.docGenNode.regenerate, { documentId: args.documentId });
    await ctx.db.patch(args.documentId, {
      status: "published",
      publishedAt: now,
      lastModifiedAt: now,
      lastModifiedBy: viewer.name,
    });
    await afterPublishing(ctx, { ...doc, status: "published" });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.published",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version}`,
    });
    if (doc.classification === "internal") {
      await notify(ctx, {
        title: "New institutional document published",
        body: `${doc.title} (${doc.ref}) v${doc.version} is now available.`,
        kind: "publication",
        link: `/documents/${args.documentId}`,
      });
    } else {
      await notify(ctx, {
        title: "Restricted document published",
        body: `${doc.ref} v${doc.version} is available to authorised officers.`,
        kind: "publication",
        link: `/documents/${args.documentId}`,
        audienceRole: "ops",
      });
    }
    return { ok: true };
  },
});

export const archive = mutation({
  args: { documentId: v.id("documents"), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!canPublish(viewer.role)) {
      throw new Error("Your role does not permit archive actions.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (doc.legalHold) {
      throw new Error("This record is under legal hold and cannot be archived for disposal.");
    }
    const now = Date.now();
    await ctx.db.patch(args.documentId, {
      status: "archived",
      archivedAt: now,
      lastModifiedAt: now,
      lastModifiedBy: viewer.name,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.archived",
      targetType: "document",
      targetId: doc.ref,
      detail: args.reason?.trim() || doc.title,
    });
    return { ok: true };
  },
});

/** Move a record to another status from the library board. Audited. */
export const setStatus = mutation({
  args: { documentId: v.id("documents"), status: documentStatusValidator },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!canPublish(viewer.role)) {
      throw new Error("Your role does not permit status changes.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (!canReadDocument(viewer, doc, viewer.policy)) {
      throw new Error("You cannot read this record.");
    }
    if (doc.status === args.status) return { ok: true };
    if (args.status === "published" && doc.status !== "approved") {
      throw new Error("The record must be approved before publication. Record a review decision first.");
    }
    if (args.status === "archived" && doc.legalHold) {
      throw new Error("This record is under legal hold and cannot be archived.");
    }
    const now = Date.now();
    await ctx.db.patch(args.documentId, {
      status: args.status,
      lastModifiedAt: now,
      lastModifiedBy: viewer.name,
      ...(args.status === "archived" ? { archivedAt: now } : {}),
      ...(args.status === "published" ? { publishedAt: now } : {}),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.updated",
      targetType: "document",
      targetId: doc.ref,
      detail: `Status ${doc.status} to ${args.status}`,
    });
    return { ok: true };
  },
});

export const restoreVersion = mutation({
  args: {
    documentId: v.id("documents"),
    versionId: v.id("documentVersions"),
    notes: v.string(),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!isPrivileged(viewer.role)) {
      throw new Error("Only a Super Administrator or CEO may restore a version.");
    }
    const doc = await ctx.db.get(args.documentId);
    const version = await ctx.db.get(args.versionId);
    if (!doc || !version || version.documentId !== args.documentId) {
      throw new Error("Version not found for this document.");
    }
    if (!args.notes.trim()) {
      throw new Error("Record the reason for restoring this version.");
    }
    const now = Date.now();
    const newVersion = nextVersion(doc.version, "minor");
    await ctx.db.patch(args.documentId, {
      content: version.content ?? doc.content,
      version: newVersion,
      status: "draft",
      lastModifiedAt: now,
      lastModifiedBy: viewer.name,
    });
    await ctx.db.insert("documentVersions", {
      documentId: args.documentId,
      version: newVersion,
      notes: `Restored from v${version.version}. ${args.notes.trim()}`,
      content: version.content ?? "",
      changedBy: viewer.name,
      createdAt: now,
      status: "draft",
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.version_restored",
      targetType: "document",
      targetId: doc.ref,
      detail: `Restored v${version.version} as v${newVersion}`,
    });
    return { version: newVersion };
  },
});

export const addComment = mutation({
  args: { documentId: v.id("documents"), body: v.string() },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!args.body.trim()) throw new Error("A comment is required.");
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) {
      throw new Error("You do not have access to this record.");
    }
    await ctx.db.insert("comments", {
      documentId: args.documentId,
      author: viewer.name,
      authorId: viewer.userId,
      body: args.body.trim(),
      createdAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.commented",
      targetType: "document",
      targetId: doc.ref,
      detail: args.body.trim().slice(0, 160),
    });
    return { ok: true };
  },
});

export const acknowledge = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) {
      throw new Error("You do not have access to this record.");
    }
    if (!doc.requiresAck) {
      throw new Error("This document does not require acknowledgement.");
    }
    const existing = await ctx.db
      .query("acknowledgements")
      .withIndex("by_user_document", (q) =>
        q.eq("userId", viewer.userId).eq("documentId", args.documentId),
      )
      .collect();
    if (existing.some((a) => a.version === doc.version)) {
      return { ok: true, already: true };
    }
    await ctx.db.insert("acknowledgements", {
      documentId: args.documentId,
      userId: viewer.userId,
      userName: viewer.name,
      version: doc.version,
      acknowledgedAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "policy.acknowledged",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version}`,
    });
    return { ok: true, already: false };
  },
});

export const myAcknowledgements = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const acks = await ctx.db
      .query("acknowledgements")
      .withIndex("by_user", (q) => q.eq("userId", viewer.userId))
      .collect();
    const results = [];
    for (const ack of acks) {
      const doc = await ctx.db.get(ack.documentId);
      if (!doc) continue;
      results.push({
        _id: ack._id,
        documentId: ack.documentId,
        title: doc.title,
        ref: doc.ref,
        version: ack.version,
        acknowledgedAt: ack.acknowledgedAt,
        current: doc.version === ack.version,
      });
    }
    return results.sort((a, b) => b.acknowledgedAt - a.acknowledgedAt);
  },
});

export const requestAccess = mutation({
  args: { documentId: v.id("documents"), reason: v.string() },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (canReadDocument(viewer, doc, viewer.policy)) {
      return { ok: true, already: true };
    }
    if (!args.reason.trim()) {
      throw new Error("Explain why access is required.");
    }
    await ctx.db.insert("accessRequests", {
      documentId: args.documentId,
      userId: viewer.userId,
      userName: viewer.name,
      reason: args.reason.trim(),
      status: "pending",
      createdAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "access.requested",
      targetType: "document",
      targetId: doc.ref,
      detail: args.reason.trim(),
    });
    await notify(ctx, {
      title: "Access request received",
      body: `${viewer.name} requested access to ${doc.title} (${doc.ref}).`,
      kind: "access",
      link: `/admin`,
      audienceRole: "admin",
    });
    return { ok: true, already: false };
  },
});

export const setAccessRoles = mutation({
  args: {
    documentId: v.id("documents"),
    accessRoles: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!isPrivileged(viewer.role)) {
      throw new Error("Only a Super Administrator or CEO may change record permissions.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    const allowed = [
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
      "partner",
      "user",
      "member",
    ];
    const grants = Array.from(new Set(args.accessRoles)).filter((r) =>
      allowed.includes(r),
    );
    await ctx.db.patch(args.documentId, {
      accessRoles: grants,
      lastModifiedAt: Date.now(),
      lastModifiedBy: viewer.name,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "permission.document_roles_changed",
      targetType: "document",
      targetId: doc.ref,
      detail:
        grants.length > 0
          ? `Explicit grants: ${grants.join(", ")}`
          : "Explicit grants removed — classification default applies.",
    });
    return { accessRoles: grants };
  },
});

export const setLegalHold = mutation({
  args: { documentId: v.id("documents"), legalHold: v.boolean() },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!isPrivileged(viewer.role)) {
      throw new Error("Only a Super Administrator or CEO may set a legal hold.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    await ctx.db.patch(args.documentId, {
      legalHold: args.legalHold,
      lastModifiedAt: Date.now(),
      lastModifiedBy: viewer.name,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: args.legalHold ? "retention.hold_applied" : "retention.hold_lifted",
      targetType: "document",
      targetId: doc.ref,
      detail: args.legalHold
        ? "Legal hold applied — disposal and archiving blocked."
        : "Legal hold lifted — retention review may resume.",
    });
    return { legalHold: args.legalHold };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    if (!canContribute(viewer.role)) {
      throw new Error("Your role does not permit file uploads.");
    }
    return await ctx.storage.generateUploadUrl();
  },
});

export const attachFile = mutation({
  args: {
    documentId: v.id("documents"),
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.number(),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) {
      throw new Error("You do not have access to this record.");
    }
    if (!canEditDocument(viewer, doc, viewer.policy, viewer.userId)) {
      throw new Error("Your role cannot edit documents at this access level.");
    }
    const ext = args.fileName.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new Error(`Unsupported file type: .${ext}`);
    }
    if (args.fileSize > MAX_FILES) {
      throw new Error("Files must be 25 MB or smaller.");
    }
    await ctx.db.patch(args.documentId, {
      storageId: args.storageId,
      fileName: args.fileName,
      fileSize: args.fileSize,
      fileFormat: ext.toUpperCase(),
      lastModifiedAt: Date.now(),
      lastModifiedBy: viewer.name,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.file_uploaded",
      targetType: "document",
      targetId: doc.ref,
      detail: `${args.fileName} (${Math.round(args.fileSize / 1024)} KB)`,
    });
    return { ok: true };
  },
});

export const fileUrl = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !doc.storageId) return null;
    if (!canReadDocument(viewer, doc, viewer.policy)) return null;
    return await ctx.storage.getUrl(doc.storageId);
  },
});

export const recordDownload = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !canReadDocument(viewer, doc, viewer.policy)) {
      throw new Error("You do not have access to this record.");
    }
    if (!(await mayDownload(ctx, viewer, doc._id))) throw new Error("Downloads need permission from the Super Administrator. Ask for access first.");
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.downloaded",
      targetType: "document",
      targetId: doc.ref,
      detail: doc.title,
    });
    return { ok: true };
  },
});

export const statusOptions = query({
  args: {},
  handler: async () => [
    "draft",
    "submitted",
    "under_review",
    "revision_requested",
    "approved",
    "published",
    "superseded",
    "archived",
  ],
});

/* ------------------------------------------------------------------ */
/* Folder and ZIP import, and sharing with people and departments      */
/* ------------------------------------------------------------------ */

const IMPORT_GRANT_ROLES = ["admin", "ceo", "ops", "lead", "manager", "finance", "comms", "partnerships", "collaborator", "volunteer", "partner"];

async function cleanGrants(
  ctx: MutationCtx,
  grants: { accessRoles?: string[]; accessUsers?: Id<"users">[]; accessDepartments?: string[]; accessUntil?: Record<string, number> },
) {
  const accessRoles = Array.from(new Set(grants.accessRoles ?? [])).filter((r) => IMPORT_GRANT_ROLES.includes(r));
  const accessUsers: Id<"users">[] = [];
  for (const id of Array.from(new Set(grants.accessUsers ?? []))) {
    const user = await ctx.db.get(id);
    if (user && !user.accessRevoked) accessUsers.push(id);
  }
  const accessDepartments = Array.from(
    new Map((grants.accessDepartments ?? []).map((d) => d.trim()).filter(Boolean).map((d) => [d.toLowerCase(), d.slice(0, 80)])).values(),
  );
  const accessUntil: Record<string, number> = {};
  for (const id of accessUsers) {
    const end = grants.accessUntil?.[id];
    if (end && end > Date.now()) accessUntil[id] = end;
  }
  return { accessRoles, accessUsers, accessDepartments, accessUntil };
}

/** People and departments a record can be shared with. Super Administrators and the CEO only. */
export const shareTargets = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !isPrivileged(viewer.role)) return { canShare: false, people: [], departments: [] };
    const users = (await ctx.db.query("users").take(500)).filter((u) => u.role && !u.accessRevoked && !u.isAnonymous);
    const { names } = await departmentNames(ctx);
    return {
      canShare: true,
      people: users
        .map((u) => ({ _id: u._id, name: u.name ?? u.email ?? "Member", email: u.email ?? "", department: u.department ?? "", role: (u.role as string) ?? "" }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      departments: names,
    };
  },
});

/** Who a record is shared with, by name, for the Access panel. */
export const accessDetails = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    const doc = await ctx.db.get(documentId);
    if (!viewer || !doc || !canReadDocument(viewer, doc, viewer.policy)) return null;
    const people = [];
    for (const id of doc.accessUsers ?? []) {
      const u = await ctx.db.get(id);
      if (u) people.push({ _id: u._id, name: u.name ?? u.email ?? "Member", email: u.email ?? "", until: doc.accessUntil?.[id] ?? null, expired: !grantLive(doc.accessUntil, id) });
    }
    // Read receipts: shown only to the people who manage sharing.
    const receipts = [];
    if (isPrivileged(viewer.role)) {
      const rows = await ctx.db.query("shareReceipts").withIndex("by_document", (q) => q.eq("documentId", documentId)).take(300);
      for (const r of rows) {
        const u = await ctx.db.get(r.userId);
        receipts.push({ userId: r.userId, name: u?.name ?? u?.email ?? "Member", firstOpenedAt: r.firstOpenedAt, lastOpenedAt: r.lastOpenedAt, opens: r.opens });
      }
      receipts.sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
    }
    return {
      canManage: isPrivileged(viewer.role),
      receipts,
      roles: doc.accessRoles ?? [],
      people,
      departments: doc.accessDepartments ?? [],
      sourcePath: doc.sourcePath ?? null,
      importBatch: doc.importBatch ?? null,
    };
  },
});

/** Share a record with roles, named people and departments. Empty lists return it to the classification default. */
export const setAccess = mutation({
  args: {
    documentIds: v.array(v.id("documents")),
    accessRoles: v.array(v.string()),
    accessUsers: v.array(v.id("users")),
    accessDepartments: v.array(v.string()),
    accessUntil: v.optional(v.record(v.string(), v.number())),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!isPrivileged(viewer.role)) throw new Error("Only a Super Administrator or CEO may change who can open a record.");
    if (args.documentIds.length > 500) throw new Error("Share up to 500 records at a time.");
    const grants = await cleanGrants(ctx, args);
    const now = Date.now();
    for (const id of args.documentIds) {
      const doc = await ctx.db.get(id);
      if (!doc) continue;
      await ctx.db.patch(id, { ...grants, lastModifiedAt: now, lastModifiedBy: viewer.name });
      await logAudit(ctx, {
        actor: viewer.name,
        actorId: viewer.userId,
        action: "permission.document_access_changed",
        targetType: "document",
        targetId: doc.ref,
        detail:
          grants.accessRoles.length + grants.accessUsers.length + grants.accessDepartments.length === 0
            ? "Sharing removed: the classification default applies."
            : `Shared with ${[
                grants.accessUsers.length ? `${grants.accessUsers.length} people` : "",
                grants.accessDepartments.length ? `departments: ${grants.accessDepartments.join(", ")}` : "",
                grants.accessRoles.length ? `roles: ${grants.accessRoles.join(", ")}` : "",
              ].filter(Boolean).join("; ")}`,
      });
    }
    return { updated: args.documentIds.length };
  },
});

/** One file from a folder or ZIP import: stores the record with its file, and any text read from it. */
export const importFile = mutation({
  args: {
    batch: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.number(),
    path: v.string(),
    title: v.string(),
    category: v.string(),
    classification: classificationValidator,
    tags: v.array(v.string()),
    /** Readable text (Word, Markdown, plain text), shown as the record's body. */
    content: v.optional(v.string()),
    /** Text read from a PDF or spreadsheet, used only for search. */
    fileText: v.optional(v.string()),
    publish: v.boolean(),
    projectId: v.optional(v.id("projects")),
    accessRoles: v.optional(v.array(v.string())),
    accessUsers: v.optional(v.array(v.id("users"))),
    accessDepartments: v.optional(v.array(v.string())),
    accessUntil: v.optional(v.record(v.string(), v.number())),
    contentHash: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!canContribute(viewer.role)) throw new Error("Your role does not permit file uploads.");
    if (!canCreateAt(viewer.role, args.classification, viewer.policy)) {
      throw new Error(`Your role cannot create ${args.classification} documents.`);
    }
    const ext = args.fileName.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      await ctx.storage.delete(args.storageId);
      throw new Error(`Unsupported file type: .${ext}`);
    }
    if (args.fileSize > MAX_FILES) {
      await ctx.storage.delete(args.storageId);
      throw new Error("Files must be 25 MB or smaller.");
    }
    const now = Date.now();
    const ref = await buildRef(ctx, args.category);
    const retention = RETENTION_DEFAULT[args.category] ?? { category: "Administrative records", years: 5 };
    const project = args.projectId ? await ctx.db.get(args.projectId) : null;
    // Only the Super Administrator or CEO can share at import; for others the classification default applies.
    const grants = isPrivileged(viewer.role) ? await cleanGrants(ctx, args) : { accessRoles: [], accessUsers: [], accessDepartments: [], accessUntil: {} };
    const publish = args.publish && canPublish(viewer.role);
    const content = (args.content ?? "").slice(0, 300_000);
    const fileText = (args.fileText ?? "").replace(/\s+/g, " ").slice(0, 200_000);
    const path = args.path.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").slice(0, 300);
    const title = (args.title.trim() || args.fileName).slice(0, 200);

    const id = await ctx.db.insert("documents", defined({
      title,
      ref,
      category: args.category,
      subcategory: path || undefined,
      description: path ? `Imported from ${path}/${args.fileName}` : `Imported file ${args.fileName}`,
      content: content || undefined,
      fileText: fileText || undefined,
      owner: viewer.name,
      department: viewer.department || "Project team",
      projectId: args.projectId,
      projectName: project?.name,
      status: publish ? "published" : "draft",
      classification: args.classification,
      retentionCategory: retention.category,
      retentionYears: retention.years,
      version: publish ? "1.0" : "0.1",
      fileFormat: ext.toUpperCase(),
      fileSize: args.fileSize,
      storageId: args.storageId,
      fileName: args.fileName.slice(0, 200),
      tags: Array.from(new Set(args.tags.map((t) => t.trim()).filter(Boolean))).slice(0, 20),
      requiresAck: false,
      createdBy: viewer.userId,
      lastModifiedBy: viewer.name,
      lastModifiedAt: now,
      publishedAt: publish ? now : undefined,
      importBatch: args.batch.slice(0, 60),
      contentHash: args.contentHash && /^[a-f0-9]{64}$/.test(args.contentHash) ? args.contentHash : undefined,
      sourcePath: path || undefined,
      ...grants,
      demo: false,
    }));
    await ctx.db.insert("documentVersions", {
      documentId: id,
      version: publish ? "1.0" : "0.1",
      notes: `Imported from ${path ? `${path}/` : ""}${args.fileName}.`,
      content: content || "",
      changedBy: viewer.name,
      createdAt: now,
      status: publish ? "published" : "draft",
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.imported",
      targetType: "document",
      targetId: ref,
      detail: `${path ? `${path}/` : ""}${args.fileName} (${Math.round(args.fileSize / 1024)} KB)`,
    });
    return { documentId: id, ref };
  },
});

/** Files already in the Hub, matched by their SHA-256 fingerprint, or by name and size for older records. */
export const findDuplicates = query({
  args: { files: v.array(v.object({ key: v.string(), hash: v.string(), name: v.string(), size: v.number() })) },
  handler: async (ctx, { files }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const out: { key: string; ref: string; title: string; documentId: Id<"documents"> | null; how: "same file" | "same name and size" }[] = [];
    let byName: Map<string, { ref: string; title: string; _id: Id<"documents">; ok: boolean }> | null = null;
    for (const f of files.slice(0, 500)) {
      const hit = /^[a-f0-9]{64}$/.test(f.hash)
        ? await ctx.db.query("documents").withIndex("by_hash", (q) => q.eq("contentHash", f.hash)).first()
        : null;
      if (hit && hit.status !== "archived") {
        const ok = canReadDocument(viewer, hit, viewer.policy);
        out.push({ key: f.key, ref: hit.ref, title: ok ? hit.title : "a record you can't open", documentId: ok ? hit._id : null, how: "same file" });
        continue;
      }
      if (!byName) {
        byName = new Map();
        for (const d of await ctx.db.query("documents").withIndex("by_last_modified").order("desc").take(1500)) {
          if (d.fileName && d.fileSize && d.status !== "archived") byName.set(`${d.fileName.toLowerCase()}#${d.fileSize}`, { ref: d.ref, title: d.title, _id: d._id, ok: canReadDocument(viewer, d, viewer.policy) });
        }
      }
      const m = byName.get(`${f.name.toLowerCase()}#${f.size}`);
      if (m) out.push({ key: f.key, ref: m.ref, title: m.ok ? m.title : "a record you can't open", documentId: m.ok ? m._id : null, how: "same name and size" });
    }
    return out;
  },
});

/** Act on many records at once: publish, archive, restore or move to another collection. */
export const bulkAction = mutation({
  args: {
    documentIds: v.array(v.id("documents")),
    action: v.union(v.literal("publish"), v.literal("archive"), v.literal("restore"), v.literal("move")),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (args.documentIds.length > 500) throw new Error("Choose up to 500 records at a time.");
    if (args.action === "move" && !args.category) throw new Error("Choose the collection to move them to.");
    const now = Date.now();
    let done = 0;
    const skipped: string[] = [];
    for (const id of args.documentIds) {
      const doc = await ctx.db.get(id);
      if (!doc || !canReadDocument(viewer, doc, viewer.policy)) continue;
      if (args.action === "move") {
        if (!canEditDocument(viewer, doc, viewer.policy, viewer.userId)) { skipped.push(`${doc.ref}: you can't edit it`); continue; }
        if (doc.category === args.category) continue;
        await ctx.db.patch(id, { category: args.category!, folder: undefined, lastModifiedAt: now, lastModifiedBy: viewer.name });
        await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.moved", targetType: "document", targetId: doc.ref, detail: `${doc.category} → ${args.category}` });
      } else if (args.action === "publish") {
        if (!canPublish(viewer.role)) throw new Error("Your role does not permit publication.");
        if (doc.status === "published") continue;
        // Reviewers publish approved records; the Super Administrator and CEO may publish drafts directly.
        if (doc.status !== "approved" && !isPrivileged(viewer.role)) { skipped.push(`${doc.ref}: needs approval first`); continue; }
        if (doc.status === "archived") { skipped.push(`${doc.ref}: archived`); continue; }
        await ctx.db.patch(id, { status: "published", publishedAt: now, version: doc.version.startsWith("0.") ? "1.0" : doc.version, lastModifiedAt: now, lastModifiedBy: viewer.name });
        await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.published", targetType: "document", targetId: doc.ref, detail: `${doc.title} (bulk)` });
        await afterPublishing(ctx, { ...doc, status: "published" });
      } else if (args.action === "archive") {
        if (!canPublish(viewer.role)) throw new Error("Your role does not permit archive actions.");
        if (doc.legalHold) { skipped.push(`${doc.ref}: under legal hold`); continue; }
        if (doc.status === "archived") continue;
        await ctx.db.patch(id, { status: "archived", archivedAt: now, lastModifiedAt: now, lastModifiedBy: viewer.name });
        await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.archived", targetType: "document", targetId: doc.ref, detail: `${doc.title} (bulk)` });
      } else {
        if (!canPublish(viewer.role)) throw new Error("Your role does not permit archive actions.");
        if (doc.status !== "archived") continue;
        await ctx.db.patch(id, { status: "draft", archivedAt: undefined, lastModifiedAt: now, lastModifiedBy: viewer.name });
        await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.restored", targetType: "document", targetId: doc.ref, detail: `${doc.title} (bulk)` });
      }
      done++;
    }
    return { done, skipped };
  },
});

/** Daily: take away a named person's access once its end date has passed. */
export const expireAccess = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const docs = await ctx.db.query("documents").take(5000);
    for (const doc of docs) {
      const until = doc.accessUntil ?? {};
      const ended = Object.entries(until).filter(([, end]) => end <= now).map(([id]) => id);
      if (!ended.length) continue;
      const nextUntil = Object.fromEntries(Object.entries(until).filter(([id]) => !ended.includes(id)));
      await ctx.db.patch(doc._id, { accessUsers: (doc.accessUsers ?? []).filter((id) => !ended.includes(id)), accessUntil: nextUntil });
      await logAudit(ctx, { actor: "System", action: "permission.access_expired", targetType: "document", targetId: doc.ref, detail: `${ended.length} ${ended.length === 1 ? "person's" : "people's"} access ended` });
    }
  },
});
