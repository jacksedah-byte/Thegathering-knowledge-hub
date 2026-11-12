import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, isPrivileged, logAudit } from "./access";

async function requireAdmin(ctx: Parameters<typeof getViewer>[0]) {
  const viewer = await getViewer(ctx);
  if (!viewer || viewer.role !== "admin") {
    throw new Error("Administrator access is required.");
  }
  return viewer;
}

export const overview = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return null;

    const documents = await ctx.db.query("documents").take(600);
    const members = await ctx.db.query("users").take(200);
    const contracts = await ctx.db.query("contracts").take(200);
    const projects = await ctx.db.query("projects").collect();
    const requests = await ctx.db
      .query("accessRequests")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();

    const bytes = documents.reduce((sum, d) => sum + (d.fileSize ?? 0), 0);
    return {
      documents: documents.length,
      published: documents.filter((d) => d.status === "published").length,
      awaitingReview: documents.filter((d) =>
        ["submitted", "under_review"].includes(d.status),
      ).length,
      archived: documents.filter((d) => d.status === "archived").length,
      legalHolds: documents.filter((d) => d.legalHold).length,
      members: members.length,
      administrators: members.filter((m) => m.role === "admin").length,
      revoked: members.filter((m) => m.accessRevoked).length,
      contracts: contracts.length,
      projects: projects.length,
      pendingAccessRequests: requests.length,
      storedBytes: bytes,
      filesAttached: documents.filter((d) => d.storageId).length,
      templates: (await ctx.db.query("templates").collect()).length,
      knowledgeArticles: (await ctx.db.query("knowledgeArticles").collect()).length,
    };
  },
});

export const auditLogs = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) return [];
    const logs = await ctx.db
      .query("auditLogs")
      .withIndex("by_created")
      .order("desc")
      .take(Math.min(args.limit ?? 60, 200));
    return logs;
  },
});

export const accessRequests = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return [];
    const requests = await ctx.db.query("accessRequests").collect();
    const results = [];
    for (const r of requests) {
      const doc = await ctx.db.get(r.documentId);
      results.push({
        ...r,
        documentTitle: doc?.title ?? "Removed record",
        documentRef: doc?.ref ?? "—",
        classification: doc?.classification ?? "internal",
      });
    }
    return results.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const resolveAccessRequest = mutation({
  args: {
    requestId: v.id("accessRequests"),
    decision: v.union(v.literal("approved"), v.literal("rejected")),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) throw new Error("Request not found.");
    const doc = await ctx.db.get(request.documentId);
    await ctx.db.patch(args.requestId, { status: args.decision });

    if (args.decision === "approved" && doc) {
      const requester = await ctx.db.get(request.userId);
      const role = (requester?.role as string | undefined) ?? "collaborator";
      const grants = doc.accessRoles ?? [];
      if (!grants.includes(role)) {
        await ctx.db.patch(doc._id, {
          accessRoles: [...grants, role],
          lastModifiedAt: Date.now(),
          lastModifiedBy: admin.name,
        });
      }
      await ctx.db.insert("notifications", {
        title: "Access granted",
        body: `Access to ${doc.title} (${doc.ref}) was approved for the ${role} role.`,
        kind: "access",
        link: `/documents/${doc._id}`,
        readBy: [],
        createdAt: Date.now(),
      });
    }

    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: `access_request.${args.decision}`,
      targetType: "document",
      targetId: doc?.ref ?? request.documentId,
      detail: `${request.userName} · ${args.note ?? "No note"}`,
    });
    return { ok: true };
  },
});

export const exportRegister = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !isPrivileged(viewer.role)) return [];
    const docs = await ctx.db.query("documents").take(600);
    return docs.map((d) => ({
      reference: d.ref,
      title: d.title,
      category: d.category,
      subcategory: d.subcategory ?? "",
      status: d.status,
      classification: d.classification,
      version: d.version,
      owner: d.owner,
      department: d.department,
      project: d.projectName ?? "",
      retentionCategory: d.retentionCategory,
      retentionYears: d.retentionYears,
      reviewDate: d.reviewDate ?? "",
      lastModified: new Date(d.lastModifiedAt).toISOString(),
      legalHold: d.legalHold ? "yes" : "no",
      requiresAcknowledgement: d.requiresAck ? "yes" : "no",
      demo: d.demo ? "yes" : "no",
    }));
  },
});

export const deleteDocument = mutation({
  args: { documentId: v.id("documents"), confirmation: v.string() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    if (args.confirmation !== "DELETE") {
      throw new Error("Type DELETE to confirm.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (doc.legalHold) {
      throw new Error("This record is under legal hold and cannot be deleted.");
    }
    if (doc.storageId) {
      await ctx.storage.delete(doc.storageId);
    }
    const versions = await ctx.db
      .query("documentVersions")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .collect();
    for (const version of versions) {
      await ctx.db.delete(version._id);
    }
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .collect();
    for (const comment of comments) {
      await ctx.db.delete(comment._id);
    }
    await ctx.db.delete(args.documentId);
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: "document.deleted",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} · retention ${doc.retentionCategory}`,
    });
    return { ok: true };
  },
});

export const publishAnnouncement = mutation({
  args: { title: v.string(), body: v.string(), category: v.string() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    if (!args.title.trim() || !args.body.trim()) {
      throw new Error("A title and body are required.");
    }
    const id = await ctx.db.insert("announcements", {
      title: args.title.trim(),
      body: args.body.trim(),
      category: args.category,
      author: admin.name,
      pinned: false,
      publishedAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: "announcement.published",
      targetType: "announcement",
      targetId: id,
      detail: args.title.trim(),
    });
    return { announcementId: id };
  },
});
