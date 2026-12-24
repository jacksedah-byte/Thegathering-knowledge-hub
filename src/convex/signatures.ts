import { v } from "convex/values";
import { sha256 } from "@oslojs/crypto/sha2";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { canEditDocument, canReadDocument, getViewer, logAudit, type Viewer } from "./access";
import { brandedEmail, sendEmail, siteUrl } from "./emails";
import { autoValues, fillFields, findFields, identityValues } from "../lib/merge-fields";
import { packForCapacity, ROLE_PACK_BY_KEY } from "../lib/role-packs";
import { applyOrgFacts } from "../lib/org-facts";
import { currentFacts } from "./orgSync";
import { signedPerson } from "./signerFacts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hashContent(text: string) {
  return hex(sha256(new TextEncoder().encode(text)));
}

export function newToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return hex(bytes);
}

/** Who may see a signature request: its sender, leadership, or anyone who can read the document. */
async function canSeeRequest(ctx: QueryCtx | MutationCtx, viewer: Viewer, req: Doc<"signatureRequests">) {
  if (viewer.role === "admin" || viewer.role === "ceo") return true;
  if (req.createdById === viewer.userId) return true;
  const doc = await ctx.db.get(req.documentId);
  return doc ? canReadDocument(viewer, doc, viewer.policy) : false;
}

function signerShape(s: Doc<"signatureSigners">, withSignature: boolean) {
  return {
    _id: s._id,
    name: s.name,
    email: s.email,
    capacity: s.capacity ?? "",
    order: s.order,
    status: s.status,
    emailedAt: s.emailedAt ?? null,
    emailError: s.emailError ?? null,
    viewedAt: s.viewedAt ?? null,
    signedAt: s.signedAt ?? null,
    signedName: s.signedName ?? null,
    signatureType: s.signatureType ?? null,
    signatureData: withSignature ? s.signatureData ?? null : null,
    declinedAt: s.declinedAt ?? null,
    declineReason: s.declineReason ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Sending                                                             */
/* ------------------------------------------------------------------ */

/**
 * For the Send for signature dialog: when each person signed their NDA and their
 * reference code, so start dates and codes in the document fill themselves in.
 */
export const personFacts = query({
  args: { emails: v.array(v.string()) },
  handler: async (ctx, { emails }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return {};
    const out: Record<string, { ndaSignedAt: number | null; code: string }> = {};
    for (const raw of emails.slice(0, 20)) {
      const email = raw.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) continue;
      const facts = await signedPerson(ctx, email);
      out[email] = { ndaSignedAt: facts.ndaSignedAt, code: facts.code };
    }
    return out;
  },
});

export const create = mutation({
  args: {
    documentId: v.id("documents"),
    signers: v.array(
      v.object({ name: v.string(), email: v.string(), capacity: v.optional(v.string()), roleKey: v.optional(v.string()) }),
    ),
    message: v.optional(v.string()),
    /** Values for the document's blanks: today's date, names and other details. */
    fields: v.optional(v.array(v.object({ key: v.string(), value: v.string() }))),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error("Document not found.");
    if (!canEditDocument(viewer, doc, viewer.policy, viewer.userId)) {
      throw new Error("Your role cannot send this document for signature.");
    }
    const original = applyOrgFacts((doc.content ?? "").trim(), doc.ref, await currentFacts(ctx));
    if (!original) {
      throw new Error("This record has no text to sign. Add the document text first.");
    }
    if ((args.fields?.length ?? 0) > 400) throw new Error("Too many details.");
    const values: Record<string, string> = {};
    for (const f of args.fields ?? []) if (f.value.trim()) values[f.key] = f.value;
    const signers = args.signers
      .map((s) => ({ name: s.name.trim(), email: s.email.trim().toLowerCase(), capacity: s.capacity?.trim(), roleKey: s.roleKey && ROLE_PACK_BY_KEY[s.roleKey] ? s.roleKey : packForCapacity(s.capacity)?.key }))
      .filter((s) => s.name || s.email);
    if (signers.length === 0) throw new Error("Add at least one person to sign.");
    if (signers.length > 20) throw new Error("A request can have up to 20 signers.");
    for (const s of signers) {
      if (!s.name) throw new Error("Every signer needs a name.");
      if (!EMAIL_RE.test(s.email)) throw new Error(`"${s.email}" is not a valid email address.`);
    }
    if (new Set(signers.map((s) => s.email)).size !== signers.length) {
      throw new Error("Each signer needs a different email address.");
    }

    const now = Date.now();
    const me = await ctx.db.get(viewer.userId);

    const fields = findFields(original);
    // A person's own name, email and role come from the signer list and the
    // sender, never from typed text. An old copy with someone else's name in a
    // signature block therefore cannot reach the document people sign.
    const identity = identityValues(fields, {
      sender: { name: viewer.name, email: me?.email, title: viewer.title || "" },
      signers: signers.map((s) => ({ name: s.name, email: s.email, title: s.capacity ?? "" })),
    });
    for (const [key, value] of Object.entries(identity)) values[key] = value;
    // Start dates and reference codes that follow from each signer's NDA, where the sender left them blank.
    const known = await Promise.all(signers.map(async (s) => {
      const facts = await signedPerson(ctx, s.email);
      return { name: s.name, email: s.email, title: s.capacity ?? "", ndaSignedAt: facts.ndaSignedAt, code: facts.code };
    }));
    const fromNda = autoValues(fields.filter((f) => f.role === "ndaDate" || f.role === "reference"), {
      signers: known.map((k) => ({ name: k.name, email: k.email, title: k.title, ndaSignedAt: k.ndaSignedAt, code: k.code })),
    });
    for (const [key, value] of Object.entries(fromNda)) if (!(values[key] ?? "").trim()) values[key] = value;

    const labels = new Map(fields.map((f) => [f.key, f.label]));
    const filled = Object.entries(values)
      .filter(([key]) => labels.has(key))
      .map(([key, value]) => ({ label: labels.get(key)!, value: value.trim().slice(0, 400) }));
    // Everyone signs the text with the details written in, not the blank template.
    const content = fillFields(original, values);
    const requestId = await ctx.db.insert("signatureRequests", {
      documentId: doc._id,
      documentRef: doc.ref,
      documentTitle: doc.title,
      version: doc.version,
      contentSnapshot: content,
      contentHash: hashContent(content),
      message: args.message?.trim() || undefined,
      createdBy: viewer.name,
      createdById: viewer.userId,
      createdByEmail: me?.email ?? undefined,
      createdAt: now,
      status: "pending",
      fields: filled.length ? filled : undefined,
    });
    for (let i = 0; i < signers.length; i++) {
      const s = signers[i];
      const signerId = await ctx.db.insert("signatureSigners", {
        requestId,
        name: s.name,
        email: s.email,
        capacity: s.capacity || undefined,
        roleKey: s.roleKey,
        order: i + 1,
        token: newToken(),
        status: "pending",
      });
      await ctx.scheduler.runAfter(0, internal.signatures.emailSigner, { signerId, kind: "request" });
    }
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "signature.requested",
      targetType: "document",
      targetId: doc.ref,
      detail: `${doc.title} v${doc.version} sent to ${signers.map((s) => s.name).join(", ")}`,
    });
    return { requestId };
  },
});

export const resend = mutation({
  args: { signerId: v.id("signatureSigners") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const signer = await ctx.db.get(args.signerId);
    if (!signer) throw new Error("Signer not found.");
    const req = await ctx.db.get(signer.requestId);
    if (!req || !(await canSeeRequest(ctx, viewer, req))) throw new Error("Not found.");
    if (req.status !== "pending" || signer.status !== "pending") {
      throw new Error("This person has already responded.");
    }
    await ctx.scheduler.runAfter(0, internal.signatures.emailSigner, { signerId: signer._id, kind: "reminder" });
    return { ok: true };
  },
});

export const cancel = mutation({
  args: { requestId: v.id("signatureRequests"), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const req = await ctx.db.get(args.requestId);
    if (!req) throw new Error("Not found.");
    const allowed = viewer.role === "admin" || viewer.role === "ceo" || req.createdById === viewer.userId;
    if (!allowed) throw new Error("Only the sender or an administrator can cancel this request.");
    if (req.status !== "pending") throw new Error("Only a request that is still waiting can be cancelled.");
    await ctx.db.patch(req._id, { status: "cancelled", closedReason: args.reason?.trim() || undefined, completedAt: Date.now() });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "signature.cancelled",
      targetType: "document",
      targetId: req.documentRef,
      detail: req.documentTitle,
    });
    return { ok: true };
  },
});

/**
 * Correct a signed copy: its title, its text, and each signer's name and role.
 * The signed copy is frozen when it is sent, so this is the one way to put a
 * mistake right after signing. Every change is kept on the record, and the
 * fingerprint from the moment of signing stays with the copy.
 */
export const edit = mutation({
  args: {
    requestId: v.id("signatureRequests"),
    documentTitle: v.optional(v.string()),
    content: v.optional(v.string()),
    message: v.optional(v.string()),
    signers: v.optional(
      v.array(v.object({ signerId: v.id("signatureSigners"), name: v.string(), capacity: v.string() })),
    ),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Not signed in.");
    const req = await ctx.db.get(args.requestId);
    if (!req) throw new Error("Not found.");
    const mayEdit = viewer.role === "admin" || viewer.role === "ceo" || req.createdById === viewer.userId;
    if (!mayEdit) throw new Error("Your role cannot edit a signed copy.");

    const now = Date.now();
    const changes: string[] = [];

    const title = args.documentTitle?.trim();
    if (title !== undefined && title.length < 3) throw new Error("Type a title of at least 3 letters.");
    const nextTitle = title && title !== req.documentTitle ? title : req.documentTitle;
    if (nextTitle !== req.documentTitle) changes.push(`Title: \u201c${req.documentTitle}\u201d \u2192 \u201c${nextTitle}\u201d`);

    let nextContent = req.contentSnapshot;
    let nextHash = req.contentHash;
    let originalHash = req.originalContentHash;
    if (args.content !== undefined) {
      const content = args.content.trim();
      if (content.length < 20) throw new Error("The text is too short to save.");
      if (content.length > 200_000) throw new Error("The text is too long to save.");
      if (content !== req.contentSnapshot) {
        nextContent = content;
        nextHash = hashContent(content);
        originalHash = req.originalContentHash ?? req.contentHash;
        changes.push("The text was corrected.");
      }
    }

    const nextMessage = args.message === undefined ? req.message : args.message.trim();
    if ((nextMessage ?? "") !== (req.message ?? "")) changes.push("The message to signers was changed.");

    // Names and roles of the people who signed. The email address stays as it was,
    // because it is the evidence of who received the private signing link.
    for (const row of args.signers ?? []) {
      const signer = await ctx.db.get(row.signerId);
      if (!signer || signer.requestId !== req._id) continue;
      const name = row.name.trim();
      if (name.length < 2) throw new Error("Every signer needs a name.");
      const capacity = row.capacity.trim();
      const patch: { name?: string; capacity?: string } = {};
      if (name !== signer.name) {
        patch.name = name;
        changes.push(`Name: \u201c${signer.name}\u201d \u2192 \u201c${name}\u201d`);
      }
      if (capacity !== (signer.capacity ?? "")) {
        patch.capacity = capacity;
        changes.push(`Role for ${name}: \u201c${signer.capacity || "none"}\u201d \u2192 \u201c${capacity || "none"}\u201d`);
      }
      if (Object.keys(patch).length) await ctx.db.patch(signer._id, patch);
    }

    if (changes.length === 0) return { ok: true, changed: false };

    const edits = [...(req.edits ?? []), { at: now, by: viewer.name, changes: changes.join("; ").slice(0, 1500) }].slice(-50);
    await ctx.db.patch(req._id, {
      documentTitle: nextTitle,
      contentSnapshot: nextContent,
      contentHash: nextHash,
      originalContentHash: originalHash,
      message: nextMessage,
      editedAt: now,
      editedBy: viewer.name,
      edits,
    });
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "signature.edited",
      targetType: "document",
      targetId: req.documentRef,
      detail: `${req.documentTitle} v${req.version}: ${changes.join("; ")}`.slice(0, 900),
    });
    return { ok: true, changed: true };
  },
});

/** What the Send for signature dialog needs: the text with its blanks, and who is sending. */
export const prepare = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const doc = await ctx.db.get(args.documentId);
    if (!doc || !canEditDocument(viewer, doc, viewer.policy, viewer.userId)) return null;
    return { content: applyOrgFacts((doc.content ?? "").trim(), doc.ref, await currentFacts(ctx)), senderName: viewer.name, senderTitle: viewer.title || undefined };
  },
});

/** The latest signatures to come back, newest first, for the dashboard. */
export const returned = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const limit = Math.min(Math.max(args.limit ?? 8, 1), 30);
    const requests = await ctx.db.query("signatureRequests").order("desc").take(200);
    const rows = [];
    for (const req of requests) {
      if (!(await canSeeRequest(ctx, viewer, req))) continue;
      const signers = await ctx.db
        .query("signatureSigners")
        .withIndex("by_request", (q) => q.eq("requestId", req._id))
        .collect();
      const signed = signers.filter((s) => s.status === "signed").length;
      for (const s of signers) {
        const at = s.status === "signed" ? s.signedAt : s.status === "declined" ? s.declinedAt : undefined;
        if (!at) continue;
        rows.push({
          key: s._id as string,
          requestId: req._id,
          documentRef: req.documentRef,
          documentTitle: req.documentTitle,
          version: req.version,
          signerName: s.signedName ?? s.name,
          signerEmail: s.email,
          outcome: s.status as "signed" | "declined",
          at,
          requestStatus: req.status,
          signed,
          total: signers.length,
        });
      }
    }
    return rows.sort((a, b) => b.at - a.at).slice(0, limit);
  },
});

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

/** Requests by state. "completed" is the signed documents repository. */
export const list = query({
  args: {
    status: v.optional(v.union(v.literal("pending"), v.literal("completed"), v.literal("closed"))),
    documentId: v.optional(v.id("documents")),
  },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    let rows: Doc<"signatureRequests">[];
    if (args.documentId) {
      rows = await ctx.db
        .query("signatureRequests")
        .withIndex("by_document", (q) => q.eq("documentId", args.documentId!))
        .collect();
    } else if (args.status === "pending" || args.status === "completed") {
      rows = await ctx.db
        .query("signatureRequests")
        .withIndex("by_status", (q) => q.eq("status", args.status as "pending" | "completed"))
        .collect();
    } else if (args.status === "closed") {
      const declined = await ctx.db.query("signatureRequests").withIndex("by_status", (q) => q.eq("status", "declined")).collect();
      const cancelled = await ctx.db.query("signatureRequests").withIndex("by_status", (q) => q.eq("status", "cancelled")).collect();
      rows = [...declined, ...cancelled];
    } else {
      rows = await ctx.db.query("signatureRequests").order("desc").take(300);
    }
    const out = [];
    for (const req of rows) {
      if (!(await canSeeRequest(ctx, viewer, req))) continue;
      const signers = await ctx.db
        .query("signatureSigners")
        .withIndex("by_request", (q) => q.eq("requestId", req._id))
        .collect();
      out.push({
        _id: req._id,
        documentId: req.documentId,
        documentRef: req.documentRef,
        documentTitle: req.documentTitle,
        version: req.version,
        status: req.status,
        createdBy: req.createdBy,
        createdAt: req.createdAt,
        completedAt: req.completedAt ?? null,
        signers: signers.sort((a, b) => a.order - b.order).map((s) => signerShape(s, false)),
      });
    }
    return out.sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt));
  },
});

/** A request with everything needed for the signed copy and its certificate. */
export const get = query({
  args: { requestId: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const req = await ctx.db.get(args.requestId);
    if (!req || !(await canSeeRequest(ctx, viewer, req))) return null;
    const signers = await ctx.db
      .query("signatureSigners")
      .withIndex("by_request", (q) => q.eq("requestId", req._id))
      .collect();
    return {
      request: {
        _id: req._id,
        documentId: req.documentId,
        documentRef: req.documentRef,
        documentTitle: req.documentTitle,
        version: req.version,
        content: req.contentSnapshot,
        contentHash: req.contentHash,
        message: req.message ?? "",
        status: req.status,
        createdBy: req.createdBy,
        createdAt: req.createdAt,
        completedAt: req.completedAt ?? null,
        closedReason: req.closedReason ?? null,
        fields: req.fields ?? [],
        editedAt: req.editedAt ?? null,
        editedBy: req.editedBy ?? null,
        originalContentHash: req.originalContentHash ?? null,
        edits: req.edits ?? [],
      },
      signers: signers.sort((a, b) => a.order - b.order).map((s) => signerShape(s, true)),
      canManage: viewer.role === "admin" || viewer.role === "ceo" || req.createdById === viewer.userId,
    };
  },
});

/** Counts for the navigation badge and dashboard. */
export const counts = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const pending = await ctx.db.query("signatureRequests").withIndex("by_status", (q) => q.eq("status", "pending")).collect();
    const completed = await ctx.db.query("signatureRequests").withIndex("by_status", (q) => q.eq("status", "completed")).collect();
    let p = 0;
    let c = 0;
    for (const r of pending) if (await canSeeRequest(ctx, viewer, r)) p++;
    for (const r of completed) if (await canSeeRequest(ctx, viewer, r)) c++;
    return { pending: p, completed: c };
  },
});

/* ------------------------------------------------------------------ */
/* Email                                                               */
/* ------------------------------------------------------------------ */

export const signerForEmail = internalQuery({
  args: { signerId: v.id("signatureSigners") },
  handler: async (ctx, args) => {
    const signer = await ctx.db.get(args.signerId);
    if (!signer) return null;
    const req = await ctx.db.get(signer.requestId);
    if (!req) return null;
    return { signer, req };
  },
});

export const recordEmail = internalMutation({
  args: { signerId: v.id("signatureSigners"), error: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await ctx.db.patch(
      args.signerId,
      args.error ? { emailError: args.error } : { emailedAt: Date.now(), emailError: undefined },
    );
  },
});

export const emailSigner = internalAction({
  args: { signerId: v.id("signatureSigners"), kind: v.union(v.literal("request"), v.literal("reminder")) },
  handler: async (ctx, args) => {
    const data = await ctx.runQuery(internal.signatures.signerForEmail, { signerId: args.signerId });
    if (!data || data.req.status !== "pending" || data.signer.status !== "pending") return;
    const { signer, req } = data;
    const site = siteUrl();
    const link = site ? `${site}/sign/${signer.token}` : `/sign/${signer.token}`;
    const lead = `${req.createdBy} of The Gathering & Co. has asked you to sign "${req.documentTitle}" (${req.documentRef}, version ${req.version}).`;
    const paragraphs = [
      `Hello ${signer.name},`,
      lead,
      ...(req.message ? [`Message: ${req.message}`] : []),
      "Open the document, read it in full, then sign with your finger, mouse or by typing your name. No account or password is needed.",
    ];
    const error = await sendEmail({
      to: signer.email,
      subject: `${args.kind === "reminder" ? "Reminder: " : ""}Please sign: ${req.documentTitle}`,
      html: brandedEmail({
        eyebrow: "Signature request",
        heading: args.kind === "reminder" ? "A reminder to sign" : "A document for you to sign",
        paragraphs,
        button: { label: "Review and sign", url: link },
        footnote: "This link is personal to you. Do not forward it. If you were not expecting this, reply to hello@thegatheringandco.online.",
      }),
      text: [...paragraphs, "", `Review and sign: ${link}`].join("\n"),
    });
    await ctx.runMutation(internal.signatures.recordEmail, { signerId: args.signerId, error: error ?? undefined });
    await ctx.runMutation(internal.mailLog.record, {
      kind: args.kind === "reminder" ? "reminder" : "signature",
      toName: signer.name,
      toEmail: signer.email,
      subject: `${args.kind === "reminder" ? "Reminder: " : ""}Please sign: ${req.documentTitle}`,
      sentBy: req.createdBy,
      sentById: req.createdById,
      error: error ?? undefined,
      documents: [{ ref: req.documentRef, title: req.documentTitle, action: "sign" }],
      signerId: signer._id,
      requestId: req._id,
    });
  },
});

export const requestForEmail = internalQuery({
  args: { requestId: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    const req = await ctx.db.get(args.requestId);
    if (!req) return null;
    const signers = await ctx.db
      .query("signatureSigners")
      .withIndex("by_request", (q) => q.eq("requestId", req._id))
      .collect();
    return { req, signers };
  },
});

/** Tells everyone when a document is fully signed, or the sender when someone declines. */
export const emailOutcome = internalAction({
  args: { requestId: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    const data = await ctx.runQuery(internal.signatures.requestForEmail, { requestId: args.requestId });
    if (!data) return;
    const { req, signers } = data;
    const site = siteUrl();
    if (req.status === "completed") {
      for (const s of signers) {
        const link = site ? `${site}/sign/${s.token}` : "";
        const paragraphs = [
          `Hello ${s.name},`,
          `Everyone has signed "${req.documentTitle}" (${req.documentRef}, version ${req.version}).`,
          "You can open and save the signed copy, with its signature certificate, from the link below.",
        ];
        await sendEmail({
          to: s.email,
          subject: `Signed: ${req.documentTitle}`,
          html: brandedEmail({ eyebrow: "Signature complete", heading: "The document is signed", paragraphs, button: link ? { label: "View the signed copy", url: link } : undefined }),
          text: [...paragraphs, "", link].join("\n"),
        });
      }
      if (req.createdByEmail && !signers.some((s) => s.email === req.createdByEmail)) {
        const link = site ? `${site}/signatures/${req._id}` : "";
        const paragraphs = [`Everyone has signed "${req.documentTitle}". It is now in Signed documents in the Knowledge Hub.`];
        await sendEmail({
          to: req.createdByEmail,
          subject: `Signed: ${req.documentTitle}`,
          html: brandedEmail({ eyebrow: "Signature complete", heading: "The document is signed", paragraphs, button: link ? { label: "Open the signed copy", url: link } : undefined }),
          text: [...paragraphs, "", link].join("\n"),
        });
      }
    } else if (req.status === "declined" && req.createdByEmail) {
      const who = signers.find((s) => s.status === "declined");
      const link = site ? `${site}/signatures/${req._id}` : "";
      const paragraphs = [
        `${who?.name ?? "A signer"} declined to sign "${req.documentTitle}".`,
        ...(who?.declineReason ? [`Their reason: ${who.declineReason}`] : []),
        "The request is closed. You can revise the document and send a new request.",
      ];
      await sendEmail({
        to: req.createdByEmail,
        subject: `Declined: ${req.documentTitle}`,
        html: brandedEmail({ eyebrow: "Signature declined", heading: "A signer declined", paragraphs, button: link ? { label: "Open the request", url: link } : undefined }),
        text: [...paragraphs, "", link].join("\n"),
      });
    }
  },
});

export type SignatureRequestId = Id<"signatureRequests">;
