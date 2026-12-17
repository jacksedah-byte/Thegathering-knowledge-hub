/** Administration: every document sent out of the Hub, and editing a record after it was sent. */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";

const MAIL_KINDS: Record<string, string> = {
  signature: "signature",
  reminder: "reminder",
  pack: "pack",
  "starter-pack": "starter-pack",
};

function bumpVersion(current: string, bump: "minor" | "major") {
  const parts = current.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const major = parts[0] ?? 1;
  const minor = parts[1] ?? 0;
  return bump === "major" ? `${major + 1}.0` : `${major}.${minor + 1}`;
}

type Row = {
  id: string;
  kind: string;
  toName: string;
  toEmail: string;
  sentBy: string;
  sentAt: number;
  status: "sent" | "failed";
  error: string | null;
  packLabel: string | null;
  requestId: string | null;
  documentId: Id<"documents"> | null;
  ref: string;
  title: string;
  action: "sign" | "read" | "share";
};

/** Every document sent out, one row per document per send, newest first. Administrators only. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return null;

    const docs = await ctx.db.query("documents").take(5000);
    const byRef = new Map(docs.map((d) => [d.ref, d]));
    const byId = new Map(docs.map((d) => [d._id as string, d]));

    const rows: Row[] = [];
    const seen = new Set<string>();

    const emails = await ctx.db.query("sentEmails").withIndex("by_sent").order("desc").take(500);
    for (const e of emails) {
      for (const d of e.documents) {
        const doc = byRef.get(d.ref);
        const key = `${d.ref}|${e.toEmail}|${Math.round(e.sentAt / 60_000)}|${d.action}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({
          id: `${e._id}-${d.ref}-${d.action}`,
          kind: MAIL_KINDS[e.kind] ?? e.kind,
          toName: e.toName,
          toEmail: e.toEmail,
          sentBy: e.sentBy,
          sentAt: e.sentAt,
          status: e.status,
          error: e.error ?? null,
          packLabel: e.packLabel ?? null,
          requestId: (e.requestId as string | undefined) ?? null,
          documentId: doc?._id ?? null,
          ref: d.ref,
          title: d.title,
          action: d.action,
        });
      }
    }

    // Emails sent from a single document's "Share by email" dialog.
    const events = await ctx.db.query("shareEvents").order("desc").take(800);
    for (const ev of events) {
      if (ev.kind !== "email") continue;
      const doc = byId.get(ev.documentId as string);
      if (!doc) continue;
      const key = `${doc.ref}|${ev.detail}|${Math.round(ev.at / 60_000)}|share`;
      if (seen.has(key)) continue;
      seen.add(key);
      const email = ev.detail.match(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/)?.[0] ?? "";
      const to = ev.detail.match(/^(?:Emailed to|Sent to)\s+([^,(]+?)\s*(?:\(|,|$)/i)?.[1] ?? email;
      rows.push({
        id: ev._id as string,
        kind: "share",
        toName: to || "Recipient",
        toEmail: email,
        sentBy: ev.by ?? "—",
        sentAt: ev.at,
        status: "sent",
        error: null,
        packLabel: null,
        requestId: null,
        documentId: doc._id,
        ref: doc.ref,
        title: doc.title,
        action: "share",
      });
    }

    return rows.sort((a, b) => b.sentAt - a.sentAt).slice(0, 800);
  },
});

/** The fields an administrator can change on a record that has already gone out. */
export const forEdit = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return null;
    const doc = await ctx.db.get(documentId);
    if (!doc) return null;
    return {
      id: doc._id,
      ref: doc.ref,
      title: doc.title,
      description: doc.description,
      content: doc.content ?? "",
      version: doc.version,
      status: doc.status,
      classification: doc.classification,
    };
  },
});

/**
 * Save a new version of a record that was already sent out.
 * Copies sent already keep the text they had; the record itself moves on.
 */
export const updateSent = mutation({
  args: {
    documentId: v.id("documents"),
    title: v.string(),
    description: v.string(),
    content: v.string(),
    notes: v.string(),
    bump: v.union(v.literal("minor"), v.literal("major")),
  },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") throw new Error("Only a Super Administrator can change a record after it was sent.");
    const doc = await ctx.db.get(a.documentId);
    if (!doc) throw new Error("Document not found.");
    const title = a.title.trim();
    const description = a.description.trim();
    if (!title) throw new Error("Add a title.");
    if (!description) throw new Error("Add a short description.");
    if (!a.notes.trim()) throw new Error("Say what changed, so the version note is clear.");

    const now = Date.now();
    const version = bumpVersion(doc.version, a.bump);
    await ctx.db.patch(doc._id, {
      title,
      description,
      content: a.content,
      version,
      lastModifiedBy: viewer.name,
      lastModifiedAt: now,
    });
    await ctx.db.insert("documentVersions", {
      documentId: doc._id,
      version,
      notes: a.notes.trim(),
      content: a.content,
      changedBy: viewer.name,
      createdAt: now,
      status: doc.status,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "document.edited_after_send",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version} → v${version}: ${a.notes.trim()}`,
    });
    return { version };
  },
});
