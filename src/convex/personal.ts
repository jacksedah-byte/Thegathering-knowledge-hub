/** Favourites, recently viewed, first-login onboarding and the library export. */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { canEditDocument, canReadDocument, getViewer, logAudit } from "./access";
import { canReadRegister, REGISTERS } from "../lib/registers";

export const isFavourite = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return false;
    return Boolean(await ctx.db.query("favourites").withIndex("by_user_document", (q) => q.eq("userId", viewer.userId).eq("documentId", documentId)).first());
  },
});

export const toggleFavourite = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const row = await ctx.db.query("favourites").withIndex("by_user_document", (q) => q.eq("userId", viewer.userId).eq("documentId", documentId)).first();
    if (row) {
      await ctx.db.delete(row._id);
      return false;
    }
    await ctx.db.insert("favourites", { userId: viewer.userId, documentId, at: Date.now() });
    return true;
  },
});

export const recordView = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return;
    const row = await ctx.db.query("recentViews").withIndex("by_user_document", (q) => q.eq("userId", viewer.userId).eq("documentId", documentId)).first();
    const now = Date.now();
    if (row) await ctx.db.patch(row._id, { at: now });
    else await ctx.db.insert("recentViews", { userId: viewer.userId, documentId, at: now });
    // Read receipt, for records shared with specific people, departments or roles.
    const doc = await ctx.db.get(documentId);
    const shared = doc && (doc.accessRoles?.length || doc.accessUsers?.length || doc.accessDepartments?.length);
    if (shared && doc.createdBy !== viewer.userId) {
      const receipt = await ctx.db.query("shareReceipts").withIndex("by_document_user", (q) => q.eq("documentId", documentId).eq("userId", viewer.userId)).first();
      if (receipt) await ctx.db.patch(receipt._id, { lastOpenedAt: now, opens: receipt.opens + 1 });
      else await ctx.db.insert("shareReceipts", { documentId, userId: viewer.userId, firstOpenedAt: now, lastOpenedAt: now, opens: 1 });
    }
  },
});

export const shelves = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const load = async (rows: { documentId: Id<"documents">; at: number }[]) => {
      const out = [];
      for (const r of rows) {
        const d = await ctx.db.get(r.documentId);
        if (d && canReadDocument(viewer, d, viewer.policy)) out.push({ id: d._id, ref: d.ref, title: d.title, status: d.status, at: r.at });
      }
      return out;
    };
    const fav = await ctx.db.query("favourites").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(50);
    const rec = await ctx.db.query("recentViews").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).take(200);
    return {
      favourites: await load(fav.sort((a, b) => b.at - a.at)),
      recent: await load(rec.sort((a, b) => b.at - a.at).slice(0, 10)),
    };
  },
});

// ---------------------------------------------------------------- First login

export const firstLogin = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const user = await ctx.db.get(viewer.userId);
    return { show: !user?.onboardedAt && viewer.role !== "partner", name: user?.name ?? "", title: user?.title ?? "", department: user?.department ?? "", role: viewer.role };
  },
});

export const completeFirstLogin = mutation({
  args: { name: v.string(), title: v.optional(v.string()), department: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const name = a.name.trim().slice(0, 120);
    if (!name) throw new Error("Add your name.");
    await ctx.db.patch(viewer.userId, { name, title: a.title?.trim().slice(0, 120) || undefined, department: a.department?.trim().slice(0, 120) || undefined, onboardedAt: Date.now() });
    return { ok: true };
  },
});

// ---------------------------------------------------------------- Library export (backup)

export const exportLibrary = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return null;
    const docs = await ctx.db.query("documents").take(5000);
    const templates = await ctx.db.query("templates").take(1000);
    const articles = await ctx.db.query("knowledgeArticles").take(1000);
    const registers: Record<string, unknown[]> = {};
    for (const r of REGISTERS) {
      if (!canReadRegister(viewer.role, r.key)) continue;
      registers[r.key] = (await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", r.key)).take(2000)).map((e) => ({ ...(e.data as object), gatherosUrl: e.gatherosUrl ?? "", documents: (e.documentRefs ?? []).join(" ") }));
    }
    return {
      exportedAt: Date.now(),
      exportedBy: viewer.name,
      documents: docs.map((d) => ({ ref: d.ref, title: d.title, category: d.category, folder: d.folder ?? null, status: d.status, version: d.version, classification: d.classification, owner: d.owner, department: d.department, description: d.description, reviewDate: d.reviewDate ?? null, effectiveDate: d.effectiveDate ?? null, approvalAuthority: d.approvalAuthority ?? null, approvedBy: d.approvedBy ?? null, lastModifiedAt: d.lastModifiedAt, files: d.files ?? [], content: d.content ?? "" })),
      templates: templates.map((t) => ({ title: t.title, description: t.description, body: t.body })),
      articles: articles.map((a) => ({ slug: a.slug, title: a.title, body: a.body })),
      registers,
    };
  },
});

export const recordExport = mutation({
  args: { documents: v.number() },
  handler: async (ctx, { documents }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") throw new Error("Administrators only.");
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "library.exported", targetType: "system", detail: `${documents} documents` });
  },
});

/** Text extracted (in the browser) from an uploaded file, so search and the assistant can find it. */
export const setFileText = mutation({
  args: { documentId: v.id("documents"), text: v.string() },
  handler: async (ctx, { documentId, text }) => {
    const viewer = await getViewer(ctx);
    const doc = await ctx.db.get(documentId);
    if (!viewer || !doc || !canEditDocument(viewer, doc, viewer.policy, viewer.userId)) throw new Error("Not allowed.");
    await ctx.db.patch(documentId, { fileText: text.replace(/\s+/g, " ").slice(0, 200_000) });
  },
});

/** Open a document by its reference (used for links between documents). */
export const idByRef = query({
  args: { ref: v.string() },
  handler: async (ctx, { ref }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const d = await ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", ref.toUpperCase())).first();
    return d && canReadDocument(viewer, d, viewer.policy) ? d._id : null;
  },
});
