import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { canDeleteDocument, getViewer, isPrivileged, logAudit } from "./access";
import { assertTwoStep } from "./mfa";
import { ROLES } from "./schema";
import { isOrgEmail } from "./orgDomain";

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
    const admin = await getViewer(ctx);
    if (!admin) throw new Error("Not signed in.");
    await assertTwoStep(ctx, admin.userId);
    if (args.confirmation !== "DELETE") {
      throw new Error("Type DELETE to confirm.");
    }
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (!canDeleteDocument(admin.role, doc, admin.policy)) {
      throw new Error("Your role cannot delete documents at this access level.");
    }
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

/** Who needs an access check: ended engagements, allowed outside addresses and administrators. */
export const accessReview = query({
  args: {},
  handler: async (ctx) => {
    const admin = await getViewer(ctx);
    if (!admin || admin.role !== "admin") return null;
    const users = await ctx.db.query("users").take(1000);
    const today = new Date().toISOString().slice(0, 10);
    const members = users
      .filter((u) => u.role && u.role !== "partner")
      .map((u) => ({
        _id: u._id,
        name: u.name ?? u.email ?? "Member",
        email: u.email ?? "",
        role: String(u.role),
        engagementEnd: u.engagementEnd ?? "",
        revoked: Boolean(u.accessRevoked),
        externalAllowed: Boolean(u.externalAllowed),
      }));
    const logs = await ctx.db
      .query("auditLogs")
      .withIndex("by_created")
      .order("desc")
      .take(300);
    const last = logs.find((l) => l.action === "access.reviewed");
    return {
      today,
      ended: members
        .filter((m) => !m.revoked && m.engagementEnd && m.engagementEnd < today)
        .sort((a, b) => a.engagementEnd.localeCompare(b.engagementEnd)),
      external: members.filter((m) => !m.revoked && m.externalAllowed),
      admins: members.filter((m) => m.role === "admin"),
      activeCount: members.filter((m) => !m.revoked).length,
      revokedCount: members.filter((m) => m.revoked).length,
      lastReview: last ? { at: last.createdAt, by: last.actor } : null,
    };
  },
});

/** Every external sharing link, newest first, so an administrator can see and cancel any of them. */
export const activeLinks = query({
  args: {},
  handler: async (ctx) => {
    const admin = await getViewer(ctx);
    if (!admin || admin.role !== "admin") return [];
    const links = await ctx.db.query("shareLinks").take(500);
    const now = Date.now();
    const out = [];
    for (const l of links.sort((a, b) => b.createdAt - a.createdAt)) {
      const doc = await ctx.db.get(l.documentId);
      out.push({
        _id: l._id,
        documentId: l.documentId,
        docRef: doc?.ref ?? "—",
        docTitle: doc?.title ?? "Removed record",
        label: l.label ?? "",
        recipientEmail: l.recipientEmail ?? "",
        createdBy: l.createdBy,
        createdAt: l.createdAt,
        expiresAt: l.expiresAt,
        views: l.views,
        lastViewedAt: l.lastViewedAt ?? null,
        revoked: l.revoked,
        state: l.revoked ? "revoked" : l.expiresAt < now ? "expired" : "active",
      });
    }
    return out;
  },
});

/** Cancel any external link, even one created by someone else. */
export const revokeLinkAny = mutation({
  args: { linkId: v.id("shareLinks") },
  handler: async (ctx, { linkId }) => {
    const admin = await requireAdmin(ctx);
    const link = await ctx.db.get(linkId);
    if (!link) throw new Error("Link not found.");
    await ctx.db.patch(linkId, { revoked: true });
    await ctx.db.insert("shareEvents", { documentId: link.documentId, kind: "link_revoked", detail: `Link${link.label ? ` "${link.label}"` : ""} revoked by an administrator`, by: admin.name, at: Date.now() });
    await logAudit(ctx, { actor: admin.name, actorId: admin.userId, action: "document.link_revoked", targetType: "link", targetId: link.label ?? linkId, detail: link.recipientEmail ?? "" });
    return { ok: true };
  },
});

/**
 * Remove a person's access in one click: stop their sign-in, end their sessions, delete their
 * portal shares, revoke external links they made, remove them from record access lists and
 * stop their device alerts. The action is recorded in the audit trail.
 */
export const removeMemberAccess = mutation({
  args: { userId: v.id("users"), reason: v.optional(v.string()) },
  handler: async (ctx, { userId, reason }) => {
    const admin = await requireAdmin(ctx);
    if (admin.userId === userId) throw new Error("You cannot remove your own access.");
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Member not found.");
    const email = (user.email ?? "").toLowerCase();
    const now = Date.now();

    await ctx.db.patch(userId, { accessRevoked: true });

    // End every signed-in session now.
    const sessions = await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", userId)).collect();
    for (const s of sessions) {
      const tokens = await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", s._id)).collect();
      for (const t of tokens) await ctx.db.delete(t._id);
      await ctx.db.delete(s._id);
    }

    // Partner portal shares.
    const grants = await ctx.db.query("portalAccess").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    for (const g of grants) await ctx.db.delete(g._id);

    // External links this person made, or that were sent to their address.
    const allLinks = await ctx.db.query("shareLinks").take(2000);
    let revokedLinks = 0;
    for (const l of allLinks) {
      if (l.revoked) continue;
      if (l.createdById === userId || (email && (l.recipientEmail ?? "").toLowerCase() === email)) {
        await ctx.db.patch(l._id, { revoked: true });
        await ctx.db.insert("shareEvents", { documentId: l.documentId, kind: "link_revoked", detail: `Link${l.label ? ` "${l.label}"` : ""} revoked because access was removed`, by: admin.name, at: now });
        revokedLinks++;
      }
    }

    // Named access grants and edit rights on records.
    const docs = await ctx.db.query("documents").take(2000);
    let records = 0;
    for (const d of docs) {
      const users = d.accessUsers ?? [];
      const editors = d.editors ?? [];
      const patch: Record<string, unknown> = {};
      if (users.includes(userId)) patch.accessUsers = users.filter((id) => id !== userId);
      if (editors.includes(userId)) patch.editors = editors.filter((id) => id !== userId);
      if (Object.keys(patch).length) {
        await ctx.db.patch(d._id, patch as never);
        records++;
      }
    }

    // Device alerts.
    const subs = await ctx.db.query("pushSubscriptions").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    for (const s of subs) await ctx.db.delete(s._id);

    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: "access.removed",
      targetType: "user",
      targetId: email || String(userId),
      detail: `${user.name ?? email} · ${sessions.length} sessions ended, ${grants.length} portal shares removed, ${revokedLinks} links revoked, ${records} records updated${reason?.trim() ? ` · ${reason.trim()}` : ""}`,
    });
    return { ok: true, sessions: sessions.length, grants: grants.length, revokedLinks, records };
  },
});

/**
 * Bulk-import people from CSV. Columns: email (required), name, role, title, department, engagementEnd.
 * Creates invitations only (no email is sent); each person gets the role when they first sign in.
 */
export const importPeople = mutation({
  args: { csv: v.string(), allowExternal: v.optional(v.boolean()) },
  handler: async (ctx, { csv, allowExternal }) => {
    const admin = await requireAdmin(ctx);
    const roles = Object.values(ROLES) as string[];
    const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error("The CSV needs a header row and at least one person.");
    const split = (line: string) => {
      const out: string[] = [];
      let cur = "", quoted = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
          else quoted = !quoted;
        } else if (ch === "," && !quoted) { out.push(cur); cur = ""; }
        else cur += ch;
      }
      out.push(cur);
      return out.map((s) => s.trim());
    };
    const headers = split(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
    const col = (name: string) => headers.indexOf(name);
    const emailCol = col("email");
    if (emailCol < 0) throw new Error("The CSV needs an 'email' column.");
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let created = 0, skipped = 0;
    const errors: string[] = [];
    const now = Date.now();
    for (let i = 1; i < lines.length; i++) {
      const cells = split(lines[i]);
      const email = (cells[emailCol] ?? "").toLowerCase();
      if (!EMAIL_RE.test(email)) { skipped++; errors.push(`Row ${i + 1}: invalid email`); continue; }
      const roleRaw = (col("role") >= 0 ? cells[col("role")] : "") || "collaborator";
      const role = roles.includes(roleRaw.toLowerCase()) ? roleRaw.toLowerCase() : null;
      if (!role) { skipped++; errors.push(`Row ${i + 1}: unknown role "${roleRaw}"`); continue; }
      const external = !isOrgEmail(email);
      if (external && !allowExternal) { skipped++; errors.push(`Row ${i + 1}: ${email} is outside the company domain`); continue; }
      const existing = await ctx.db.query("invitations").withIndex("by_email", (q) => q.eq("email", email)).first();
      if (existing && !existing.cancelledAt && !existing.acceptedAt) { skipped++; continue; }
      const userExisting = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
      if (userExisting?.role && !userExisting.accessRevoked) { skipped++; continue; }
      await ctx.db.insert("invitations", {
        email,
        name: col("name") >= 0 ? cells[col("name")] || undefined : undefined,
        role: role as never,
        title: col("title") >= 0 ? cells[col("title")] || undefined : undefined,
        department: col("department") >= 0 ? cells[col("department")] || undefined : undefined,
        engagementEnd: col("engagementend") >= 0 ? cells[col("engagementend")] || undefined : undefined,
        invitedBy: admin.name,
        invitedAt: now,
        ...(external ? { allowExternal: true } : {}),
      });
      created++;
    }
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: "members.imported",
      targetType: "system",
      detail: `${created} invitations added, ${skipped} skipped`,
    });
    return { created, skipped, errors: errors.slice(0, 20) };
  },
});

/** Records that an administrator has checked the access list. */
export const markAccessReviewDone = mutation({
  args: {},
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: "access.reviewed",
      targetType: "policy",
      detail: "Access review completed in Administration",
    });
    return { ok: true };
  },
});

export const saveKnowledgeArticle = mutation({
  args: {
    id: v.optional(v.id("knowledgeArticles")),
    section: v.string(),
    title: v.string(),
    summary: v.string(),
    body: v.string(),
    status: v.string(),
    order: v.number(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    if (!args.title.trim() || !args.summary.trim() || !args.body.trim()) {
      throw new Error("A title, summary and body are required.");
    }
    const base =
      args.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "article";
    let slug = base;
    for (let attempt = 0; attempt < 100; attempt++) {
      const existing = await ctx.db
        .query("knowledgeArticles")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();
      if (!existing || existing._id === args.id) break;
      slug = `${base}-${attempt + 2}`;
    }
    const payload = {
      section: args.section.trim(),
      title: args.title.trim(),
      slug,
      summary: args.summary.trim(),
      body: args.body.trim(),
      status: args.status,
      order: args.order,
      updatedAt: Date.now(),
    };
    let id = args.id;
    if (id) {
      const existing = await ctx.db.get(id);
      if (!existing) throw new Error("Article not found.");
      await ctx.db.patch(id, payload);
    } else {
      id = await ctx.db.insert("knowledgeArticles", payload);
    }
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: args.id ? "knowledge.updated" : "knowledge.created",
      targetType: "knowledge_article",
      targetId: slug,
      detail: args.title.trim(),
    });
    return { id, slug };
  },
});

export const savePosition = mutation({
  args: {
    id: v.optional(v.id("positions")),
    title: v.string(),
    reportsTo: v.string(),
    holder: v.string(),
    responsibilities: v.array(v.string()),
    category: v.string(),
    order: v.number(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    if (!args.title.trim()) throw new Error("A position title is required.");
    const payload = {
      title: args.title.trim(),
      reportsTo: args.reportsTo.trim() || "To be confirmed",
      holder: args.holder.trim() || "Vacant",
      responsibilities: args.responsibilities
        .map((item) => item.trim())
        .filter(Boolean),
      category: args.category.trim() || "Operations",
      order: args.order,
    };
    let id = args.id;
    if (id) {
      const existing = await ctx.db.get(id);
      if (!existing) throw new Error("Position not found.");
      await ctx.db.patch(id, payload);
    } else {
      id = await ctx.db.insert("positions", payload);
    }
    await logAudit(ctx, {
      actor: admin.name,
      actorId: admin.userId,
      action: args.id ? "position.updated" : "position.created",
      targetType: "position",
      targetId: args.title.trim(),
      detail: payload.holder,
    });
    return { id };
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
