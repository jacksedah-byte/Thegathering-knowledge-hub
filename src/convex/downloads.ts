import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { canReadDocument, getViewer, logAudit, type Viewer } from "./access";

/**
 * Downloads, printing and exports are off for everyone except the Super Administrator.
 * Others get them only when the Super Administrator gives access (for one document or all,
 * for a set time or until taken away), usually in answer to a request.
 */

const DAY = 86_400_000;
export const isSuper = (viewer: Pick<Viewer, "role"> | null | undefined) => viewer?.role === "admin";

const live = (g: Doc<"downloadGrants">, now: number) => !g.revokedAt && (!g.expiresAt || g.expiresAt > now);

async function grantsOf(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  const now = Date.now();
  return (await ctx.db.query("downloadGrants").withIndex("by_user", (q) => q.eq("userId", userId)).collect()).filter((g) => live(g, now));
}

/** Can this person open the document: through the library, or through the partner portal. */
async function canOpen(ctx: QueryCtx | MutationCtx, viewer: Viewer, doc: Doc<"documents">) {
  if (canReadDocument(viewer, doc, viewer.policy)) return true;
  const grants = await ctx.db.query("portalAccess").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).collect();
  return grants.some((g) => g.documentId === doc._id);
}

/** May this person download this document (or, with no document, export lists and registers)? */
export async function mayDownload(ctx: QueryCtx | MutationCtx, viewer: Viewer, documentId?: Id<"documents">) {
  if (isSuper(viewer)) return true;
  const grants = await grantsOf(ctx, viewer.userId);
  return grants.some((g) => !g.documentId || (documentId && g.documentId === documentId));
}

/** What the signed-in person may download, for showing or hiding the buttons. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    if (isSuper(viewer)) return { superAdmin: true, all: true, documents: [] as string[], allUntil: null, pending: [] as string[], pendingAll: false };
    const grants = await grantsOf(ctx, viewer.userId);
    const allGrant = grants.filter((g) => !g.documentId).sort((a, b) => (b.expiresAt ?? Infinity) - (a.expiresAt ?? Infinity))[0];
    const pending = (await ctx.db.query("downloadRequests").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).collect()).filter((r) => r.status === "pending");
    return {
      superAdmin: false,
      all: Boolean(allGrant),
      allUntil: allGrant?.expiresAt ?? null,
      documents: grants.filter((g) => g.documentId).map((g) => String(g.documentId)),
      pending: pending.filter((r) => r.documentId).map((r) => String(r.documentId)),
      pendingAll: pending.some((r) => !r.documentId),
    };
  },
});

/** Called just before a download, print or export: checks permission and records it. */
export const record = mutation({
  args: { documentId: v.optional(v.id("documents")), what: v.string() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    let label = a.what.slice(0, 120);
    if (a.documentId) {
      const doc = await ctx.db.get(a.documentId);
      if (!doc || !(await canOpen(ctx, viewer, doc))) throw new Error("You do not have access to this record.");
      label = `${label}: ${doc.ref} ${doc.title}`;
    }
    if (!(await mayDownload(ctx, viewer, a.documentId))) throw new Error("Downloads need permission from the Super Administrator. Ask for access first.");
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "download", targetType: a.documentId ? "document" : "export", targetId: a.documentId ? String(a.documentId) : a.what, detail: label });
    return { ok: true };
  },
});

export const request = mutation({
  args: { documentId: v.optional(v.id("documents")), reason: v.string() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const reason = a.reason.trim();
    if (reason.length < 4) throw new Error("Say briefly why you need to download it.");
    let doc: Doc<"documents"> | null = null;
    if (a.documentId) {
      doc = await ctx.db.get(a.documentId);
      if (!doc || !(await canOpen(ctx, viewer, doc))) throw new Error("You do not have access to this record.");
    }
    const open = (await ctx.db.query("downloadRequests").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).collect())
      .find((r) => r.status === "pending" && String(r.documentId ?? "") === String(a.documentId ?? ""));
    if (open) return { already: true };
    await ctx.db.insert("downloadRequests", {
      userId: viewer.userId, email: viewer.email, name: viewer.name,
      documentId: doc?._id, ref: doc?.ref, title: doc?.title,
      reason: reason.slice(0, 600), status: "pending", createdAt: Date.now(),
    });
    await ctx.db.insert("notifications", {
      title: `${viewer.name} asks to download ${doc ? doc.ref : "documents"}`,
      body: `${doc ? `${doc.title}. ` : "Downloads for every document. "}Reason: ${reason.slice(0, 200)}`,
      kind: "approval", link: "/admin?tab=downloads", audienceRole: "admin", readBy: [], createdAt: Date.now(),
    });
    return { already: false };
  },
});

/* ---------------- Super Administrator ---------------- */

async function requireSuper(ctx: QueryCtx | MutationCtx) {
  const viewer = await getViewer(ctx);
  if (!isSuper(viewer)) throw new Error("Only the Super Administrator can manage downloads.");
  return viewer!;
}

export const overview = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!isSuper(viewer)) return null;
    const now = Date.now();
    const pending = await ctx.db.query("downloadRequests").withIndex("by_status", (q) => q.eq("status", "pending")).order("desc").take(200);
    const recent = (await ctx.db.query("downloadRequests").order("desc").take(60)).filter((r) => r.status !== "pending").slice(0, 20);
    const grants = (await ctx.db.query("downloadGrants").order("desc").take(500)).filter((g) => live(g, now));
    const people = (await ctx.db.query("users").take(1000))
      .filter((u) => u.email && !u.accessRevoked && u.role !== "admin")
      .map((u) => ({ id: u._id, name: u.name ?? u.email!, email: u.email!, role: u.role ?? "" }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const shape = (r: Doc<"downloadRequests">) => ({ id: r._id, name: r.name, email: r.email, documentId: r.documentId ?? null, ref: r.ref ?? null, title: r.title ?? null, reason: r.reason, status: r.status, createdAt: r.createdAt, decidedBy: r.decidedBy ?? null, decidedAt: r.decidedAt ?? null });
    return {
      pending: pending.map(shape),
      recent: recent.map(shape),
      grants: grants.map((g) => ({ id: g._id, name: g.name, email: g.email, ref: g.ref ?? null, documentId: g.documentId ?? null, expiresAt: g.expiresAt ?? null, grantedBy: g.grantedBy, grantedAt: g.grantedAt, note: g.note ?? null })),
      people,
    };
  },
});

async function addGrant(ctx: MutationCtx, by: Viewer, a: { userId: Id<"users">; documentId?: Id<"documents">; days?: number | null; note?: string }) {
  const user = await ctx.db.get(a.userId);
  if (!user?.email) throw new Error("That person no longer has an account.");
  const doc = a.documentId ? await ctx.db.get(a.documentId) : null;
  const now = Date.now();
  const days = a.days && a.days > 0 ? Math.min(a.days, 365) : null;
  const grantId = await ctx.db.insert("downloadGrants", {
    userId: user._id, email: user.email, name: user.name ?? user.email,
    documentId: doc?._id, ref: doc?.ref,
    expiresAt: days ? now + days * DAY : undefined,
    grantedBy: by.name, grantedAt: now, note: a.note?.trim().slice(0, 300) || undefined,
  });
  await ctx.db.insert("notifications", {
    title: doc ? `You can download ${doc.ref}` : "You can download documents",
    body: `${by.name} gave you download access${doc ? ` to ${doc.title}` : " to every document you can open"}${days ? ` for ${days} ${days === 1 ? "day" : "days"}` : ""}.`,
    kind: "info", link: doc ? `/documents/${doc._id}` : "/documents", audienceUser: user._id, readBy: [], createdAt: now,
  });
  await logAudit(ctx, { actor: by.name, actorId: by.userId, action: "download.granted", targetType: "person", targetId: user.email, detail: `${doc ? doc.ref : "All documents"}${days ? `, ${days} days` : ", no end date"}` });
  return grantId;
}

export const decide = mutation({
  args: { requestId: v.id("downloadRequests"), approve: v.boolean(), scope: v.optional(v.union(v.literal("document"), v.literal("all"))), days: v.optional(v.union(v.number(), v.null())) },
  handler: async (ctx, a) => {
    const viewer = await requireSuper(ctx);
    const req = await ctx.db.get(a.requestId);
    if (!req || req.status !== "pending") throw new Error("That request has already been answered.");
    const now = Date.now();
    if (!a.approve) {
      await ctx.db.patch(req._id, { status: "declined", decidedBy: viewer.name, decidedAt: now });
      await ctx.db.insert("notifications", { title: `Download request declined`, body: `${viewer.name} declined your request${req.ref ? ` for ${req.ref}` : ""}. You can still read it in the Hub.`, kind: "info", audienceUser: req.userId, readBy: [], createdAt: now });
      return { ok: true };
    }
    const grantId = await addGrant(ctx, viewer, { userId: req.userId, documentId: a.scope === "all" ? undefined : req.documentId, days: a.days ?? null, note: req.reason });
    await ctx.db.patch(req._id, { status: "approved", decidedBy: viewer.name, decidedAt: now, grantId });
    return { ok: true };
  },
});

export const grant = mutation({
  args: { userId: v.id("users"), documentId: v.optional(v.id("documents")), days: v.optional(v.union(v.number(), v.null())), note: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const viewer = await requireSuper(ctx);
    await addGrant(ctx, viewer, a);
    return { ok: true };
  },
});

export const revoke = mutation({
  args: { grantId: v.id("downloadGrants") },
  handler: async (ctx, a) => {
    const viewer = await requireSuper(ctx);
    const g = await ctx.db.get(a.grantId);
    if (!g || g.revokedAt) return { ok: true };
    await ctx.db.patch(g._id, { revokedAt: Date.now(), revokedBy: viewer.name });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "download.revoked", targetType: "person", targetId: g.email, detail: g.ref ?? "All documents" });
    return { ok: true };
  },
});

/** Documents to choose from when giving access to one document. */
export const documentChoices = query({
  args: { search: v.string() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!isSuper(viewer)) return [];
    const term = a.search.trim().toLowerCase();
    if (term.length < 2) return [];
    const docs = await ctx.db.query("documents").take(2000);
    return docs.filter((d) => d.status !== "archived" && (d.ref.toLowerCase().includes(term) || d.title.toLowerCase().includes(term))).slice(0, 12).map((d) => ({ id: d._id, ref: d.ref, title: d.title }));
  },
});
