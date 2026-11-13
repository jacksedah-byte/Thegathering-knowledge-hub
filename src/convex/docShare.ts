import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalQuery, mutation, query } from "./_generated/server";
import { canReadDocument, getViewer, logAudit } from "./access";
import { assertTwoStep } from "./mfa";
import { brandedEmail, sendEmail, siteUrl } from "./emails";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Members, for choosing who may edit a document. Administrators only. */
export const members = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return [];
    const users = await ctx.db.query("users").take(500);
    return users
      .filter((u) => u.role && !u.accessRevoked)
      .map((u) => ({ _id: u._id, name: u.name || u.email || "Member", email: u.email ?? "", role: u.role as string }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
});

/** Who may edit: everyone the access levels allow, or only administrators plus named people. */
export const setEditors = mutation({
  args: { documentId: v.id("documents"), restricted: v.boolean(), editors: v.array(v.id("users")) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") throw new Error("Only a Super Administrator can choose who edits a document.");
    await assertTwoStep(ctx, viewer.userId);
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    const editors = [...new Set(args.editors)];
    await ctx.db.patch(doc._id, { editRestricted: args.restricted, editors });
    const names: string[] = [];
    for (const id of editors) {
      const u = await ctx.db.get(id);
      if (u) names.push(u.name || u.email || "Member");
    }
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "permission.editors_changed",
      targetType: "document",
      targetId: doc.ref,
      detail: args.restricted ? `Editing limited to administrators${names.length ? ` and ${names.join(", ")}` : ""}` : "Editing follows the access levels",
    });
    return { ok: true };
  },
});

/** Document control fields set by administrators. */
export const setControl = mutation({
  args: {
    documentId: v.id("documents"),
    folder: v.optional(v.string()),
    approvalAuthority: v.optional(v.string()),
    effectiveDate: v.optional(v.string()),
    reviewDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) throw new Error("Only administrators can change document control details.");
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    const patch: Record<string, string | undefined> = {};
    if (args.folder !== undefined) patch.folder = args.folder || undefined;
    if (args.approvalAuthority !== undefined) patch.approvalAuthority = args.approvalAuthority.trim() || undefined;
    if (args.effectiveDate !== undefined) patch.effectiveDate = args.effectiveDate || undefined;
    if (args.reviewDate !== undefined) patch.reviewDate = args.reviewDate || undefined;
    await ctx.db.patch(doc._id, patch);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.control_updated", targetType: "document", targetId: doc.ref, detail: Object.keys(patch).join(", ") });
    return { ok: true };
  },
});

/** Email a document to people: a link to the Hub record, plus its files attached when allowed. */
export const share = mutation({
  args: {
    documentId: v.id("documents"),
    to: v.array(v.string()),
    message: v.optional(v.string()),
    attachFiles: v.boolean(),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !canReadDocument(viewer.role, doc, viewer.policy)) throw new Error("Document not found.");
    if (doc.classification === "restricted" && !["admin", "ceo"].includes(viewer.role)) {
      throw new Error("Restricted records can only be emailed by an administrator.");
    }
    const to = [...new Set(args.to.map((e) => e.trim().toLowerCase()).filter(Boolean))];
    if (to.length === 0) throw new Error("Add at least one email address.");
    if (to.length > 20) throw new Error("Send to up to 20 people at a time.");
    for (const e of to) if (!EMAIL_RE.test(e)) throw new Error(`"${e}" is not a valid email address.`);
    for (const email of to) {
      await ctx.scheduler.runAfter(0, internal.docShare.send, {
        documentId: doc._id,
        to: email,
        from: viewer.name,
        message: args.message?.trim().slice(0, 2000) || undefined,
        attachFiles: args.attachFiles,
      });
    }
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.shared_by_email",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version} to ${to.join(", ")}${args.attachFiles ? " (files attached)" : ""}`,
    });
    await ctx.db.insert("shareEvents", { documentId: doc._id, kind: "email", detail: `Emailed to ${to.join(", ")}${args.attachFiles ? " with files attached" : ""}`, by: viewer.name, at: Date.now() });
    return { sent: to.length };
  },
});

export const forSend = internalQuery({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.documentId);
    if (!doc) return null;
    const storageUrl = doc.storageId ? await ctx.storage.getUrl(doc.storageId) : null;
    return { doc, storageUrl };
  },
});

export const send = internalAction({
  args: { documentId: v.id("documents"), to: v.string(), from: v.string(), message: v.optional(v.string()), attachFiles: v.boolean() },
  handler: async (ctx, args) => {
    const data = await ctx.runQuery(internal.docShare.forSend, { documentId: args.documentId });
    if (!data) return;
    const { doc, storageUrl } = data;
    const site = siteUrl();
    const link = site ? `${site}/documents/${doc._id}` : "";
    const files: { filename: string; path: string }[] = [];
    if (args.attachFiles) {
      for (const f of doc.files ?? []) {
        if (site && f.url.startsWith("/")) {
          files.push({ filename: decodeURIComponent(f.url.split("/").pop() || `${doc.ref}.${f.format.toLowerCase()}`), path: `${site}${f.url}` });
        }
      }
      if (storageUrl) files.push({ filename: doc.fileName || `${doc.ref}`, path: storageUrl });
    }
    const paragraphs = [
      `${args.from} has shared "${doc.title}" (${doc.ref}, version ${doc.version}) with you from The Gathering & Co. Knowledge Hub.`,
      ...(args.message ? [`Message: ${args.message}`] : []),
      files.length
        ? `The document${files.length > 1 ? "s are" : " is"} attached to this email.`
        : "Team members can open it in the Knowledge Hub with the button below.",
      ...(doc.classification !== "internal" ? [`This document is classified ${doc.classification}. Please don't forward it.`] : []),
    ];
    const compose = (withFiles: boolean) => {
      const body = withFiles ? paragraphs : paragraphs.map((t) => (t.includes("attached to this email") ? "Open it in the Knowledge Hub with the button below." : t));
      return {
        to: args.to,
        subject: `${doc.title} — The Gathering & Co.`,
        html: brandedEmail({ eyebrow: "Shared document", heading: doc.title, paragraphs: body, button: link ? { label: "Open in the Knowledge Hub", url: link } : undefined }),
        text: [...body, "", link].join("\n"),
        attachments: withFiles ? files.slice(0, 6) : undefined,
      };
    };
    const error = await sendEmail(compose(files.length > 0));
    // If the files can't be fetched for attaching, still send the link.
    if (error && files.length) await sendEmail(compose(false));
  },
});
