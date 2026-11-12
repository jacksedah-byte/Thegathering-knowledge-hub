import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  canContribute,
  canPublish,
  canReadDocument,
  getViewer,
  logAudit,
} from "./access";
import { defined } from "./utils";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    const projects = await ctx.db.query("projects").collect();
    const allDocs = await ctx.db.query("documents").take(600);
    const docs = allDocs.filter((d) => canReadDocument(viewer.role, d, viewer.policy));
    return projects
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => {
        const projectDocs = docs.filter((d) => d.projectId === p._id);
        const complete = p.archiveChecklist.filter((c) => c.complete).length;
        return {
          _id: p._id,
          name: p.name,
          slug: p.slug,
          programmeType: p.programmeType,
          lifecycle: p.lifecycle,
          year: p.year ?? "",
          description: p.description,
          audience: p.audience ?? "",
          location: p.location ?? "",
          lead: p.lead,
          partners: p.partners,
          demo: p.demo,
          updatedAt: p.updatedAt,
          documentCount: projectDocs.length,
          archiveComplete: complete === p.archiveChecklist.length,
          archiveProgress: Math.round((complete / p.archiveChecklist.length) * 100),
        };
      });
  },
});

export const get = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return null;
    const project = await ctx.db.get(args.projectId);
    if (!project) return null;
    const docs = await ctx.db.query("documents").take(600);
    const projectDocs = docs
      .filter(
        (d) =>
          d.projectId === args.projectId &&
          canReadDocument(viewer.role, d, viewer.policy),
      )
      .sort((a, b) => b.lastModifiedAt - a.lastModifiedAt)
      .map((d) => ({
        _id: d._id,
        title: d.title,
        ref: d.ref,
        category: d.category,
        status: d.status,
        version: d.version,
        classification: d.classification,
        lastModifiedAt: d.lastModifiedAt,
        requiresAck: d.requiresAck,
        demo: d.demo,
        fileFormat: d.fileFormat,
        owner: d.owner,
        projectName: d.projectName,
        tags: d.tags,
        reviewDate: d.reviewDate,
      }));
    return { ...project, documents: projectDocs };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    programmeType: v.string(),
    lifecycle: v.string(),
    year: v.optional(v.string()),
    description: v.string(),
    lead: v.string(),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    if (!canContribute(viewer.role)) {
      throw new Error("Your role does not permit project creation.");
    }
    if (!args.name.trim()) throw new Error("A project name is required.");
    const existing = await ctx.db
      .query("projects")
      .withIndex("by_slug", (q) => q.eq("slug", args.name.toLowerCase()))
      .first();
    const slug =
      (args.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "project") + (existing ? `-${Date.now().toString().slice(-4)}` : "");
    const id = await ctx.db.insert("projects", defined({
      name: args.name.trim(),
      slug,
      programmeType: args.programmeType,
      lifecycle: args.lifecycle,
      year: args.year,
      description: args.description.trim(),
      lead: args.lead,
      partners: [],
      archiveChecklist: [
        "Concept and planning records",
        "Partnerships and stakeholder records",
        "Finance and procurement records",
        "Production and operations records",
        "Communications and media records",
        "Post-event report",
        "Attendance and evaluation records",
        "Lessons learned",
        "Final assets and outstanding obligations",
      ].map((label) => ({ label, complete: false })),
      demo: false,
      updatedAt: Date.now(),
    }));
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "project.created",
      targetType: "project",
      targetId: args.name,
      detail: `${args.programmeType} · ${args.lifecycle}`,
    });
    return { projectId: id };
  },
});

export const updateLifecycle = mutation({
  args: { projectId: v.id("projects"), lifecycle: v.string() },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canContribute(viewer.role)) {
      throw new Error("Your role does not permit project updates.");
    }
    const project = await ctx.db.get(args.projectId);
    if (!project) throw new Error("Project not found.");
    await ctx.db.patch(args.projectId, {
      lifecycle: args.lifecycle,
      updatedAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "project.lifecycle_changed",
      targetType: "project",
      targetId: project.name,
      detail: `${project.lifecycle} → ${args.lifecycle}`,
    });
    return { ok: true };
  },
});

export const toggleArchiveItem = mutation({
  args: {
    projectId: v.id("projects"),
    index: v.number(),
    complete: v.boolean(),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !canPublish(viewer.role)) {
      throw new Error("Your role does not permit archive confirmation.");
    }
    const project = await ctx.db.get(args.projectId);
    if (!project) throw new Error("Project not found.");
    if (args.index < 0 || args.index >= project.archiveChecklist.length) {
      throw new Error("Archive section not found.");
    }
    const checklist = project.archiveChecklist.map((item, i) =>
      i === args.index ? { ...item, complete: args.complete } : item,
    );
    await ctx.db.patch(args.projectId, {
      archiveChecklist: checklist,
      updatedAt: Date.now(),
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "archive.checklist_updated",
      targetType: "project",
      targetId: project.name,
      detail: `${project.archiveChecklist[args.index].label}: ${args.complete ? "complete" : "reopened"}`,
    });
    return { ok: true };
  },
});
