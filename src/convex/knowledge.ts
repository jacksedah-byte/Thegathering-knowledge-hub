import { v } from "convex/values";
import { query } from "./_generated/server";
import { getViewer } from "./access";

export const articles = query({
  args: { section: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    const all = await ctx.db.query("knowledgeArticles").collect();
    return all
      .filter((a) => !args.section || a.section === args.section)
      .sort((a, b) => a.order - b.order)
      .map((a) => ({
        _id: a._id,
        section: a.section,
        title: a.title,
        slug: a.slug,
        summary: a.summary,
        body: a.body,
        status: a.status,
        order: a.order,
        updatedAt: a.updatedAt,
      }));
  },
});

export const article = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return null;
    const article = await ctx.db
      .query("knowledgeArticles")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!article) return null;
    return article;
  },
});

/** Guides and knowledge articles that match a search term, for the global search box. */
export const search = query({
  args: { q: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    const term = args.q.trim().toLowerCase();
    if (term.length < 2) return [];
    const all = await ctx.db.query("knowledgeArticles").collect();
    return all
      .filter((a) =>
        [a.title, a.summary, a.body, a.section].join(" ").toLowerCase().includes(term),
      )
      .sort((a, b) => a.order - b.order)
      .slice(0, Math.min(args.limit ?? 6, 20))
      .map((a) => ({
        _id: a._id,
        title: a.title,
        slug: a.slug,
        section: a.section,
        summary: a.summary,
      }));
  },
});

export const templates = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    const all = await ctx.db.query("templates").collect();
    return all
      .filter((t) => !args.category || t.category === args.category)
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((t) => ({
        _id: t._id,
        title: t.title,
        category: t.category,
        description: t.description,
        format: t.format,
        requiresReview: t.requiresReview,
        updatedAt: t.updatedAt,
      }));
  },
});

export const template = query({
  args: { templateId: v.id("templates") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return null;
    const t = await ctx.db.get(args.templateId);
    if (!t) return null;
    return {
      _id: t._id,
      title: t.title,
      category: t.category,
      description: t.description,
      format: t.format,
      requiresReview: t.requiresReview,
      body: t.body,
      updatedAt: t.updatedAt,
    };
  },
});

export const systems = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    return await ctx.db.query("systems").collect();
  },
});

export const positions = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    return await ctx.db
      .query("positions")
      .withIndex("by_order")
      .order("asc")
      .collect();
  },
});

export const retentionRules = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    return await ctx.db
      .query("retentionRules")
      .withIndex("by_order")
      .order("asc")
      .collect();
  },
});

export const announcements = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role === "partner") return [];
    const all = await ctx.db.query("announcements").collect();
    return all.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.publishedAt - a.publishedAt;
    });
  },
});

export const engagements = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo", "ops", "lead"].includes(viewer.role)) {
      return [];
    }
    const all = await ctx.db.query("engagements").collect();
    return all.sort((a, b) => a.startDate.localeCompare(b.startDate));
  },
});
