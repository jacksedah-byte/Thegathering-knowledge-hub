import { v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { logAudit } from "./access";
import { afterSigning } from "./tgcEvents";
import { afterJoiningSignature } from "./joining";

/**
 * Public signing, reached through each signer's private link (/sign/<token>).
 * No account is needed: the token is a 256-bit random value sent only to the
 * signer's email address.
 */

async function bySigner(ctx: QueryCtx | MutationCtx, token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const signer = await ctx.db
    .query("signatureSigners")
    .withIndex("by_token", (q) => q.eq("token", token))
    .first();
  if (!signer) return null;
  const req = await ctx.db.get(signer.requestId);
  if (!req) return null;
  return { signer, req };
}

export const forToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const found = await bySigner(ctx, args.token);
    if (!found) return null;
    const { signer, req } = found;
    const all = await ctx.db
      .query("signatureSigners")
      .withIndex("by_request", (q) => q.eq("requestId", req._id))
      .collect();
    const completed = req.status === "completed";
    return {
      request: {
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
      },
      me: {
        name: signer.name,
        email: signer.email,
        capacity: signer.capacity ?? "",
        status: signer.status,
        signedAt: signer.signedAt ?? null,
        signedName: signer.signedName ?? null,
        signatureType: signer.signatureType ?? null,
        signatureData: signer.signatureData ?? null,
      },
      // Other signers' signatures are shown only once everyone has signed.
      signers: all
        .sort((a, b) => a.order - b.order)
        .map((s) => {
          const show = completed || s._id === signer._id;
          return {
            name: s.name,
            capacity: s.capacity ?? "",
            status: s.status,
            signedAt: s.signedAt ?? null,
            signedName: show ? s.signedName ?? null : null,
            signatureType: show ? s.signatureType ?? null : null,
            signatureData: show ? s.signatureData ?? null : null,
            email: show ? s.email : null,
          };
        }),
    };
  },
});

export const markViewed = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const found = await bySigner(ctx, args.token);
    if (!found || found.signer.viewedAt) return;
    await ctx.db.patch(found.signer._id, { viewedAt: Date.now() });
  },
});

export const sign = mutation({
  args: {
    token: v.string(),
    signedName: v.string(),
    signatureType: v.union(v.literal("drawn"), v.literal("typed")),
    signatureData: v.optional(v.string()),
    agree: v.boolean(),
    userAgent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const found = await bySigner(ctx, args.token);
    if (!found) throw new Error("This signing link is not valid.");
    const { signer, req } = found;
    if (req.status !== "pending") throw new Error("This request is no longer open for signing.");
    if (signer.status !== "pending") throw new Error("You have already responded to this request.");
    if (!args.agree) throw new Error("Please confirm that you have read the document and agree to sign it electronically.");
    const name = args.signedName.trim();
    if (name.length < 2) throw new Error("Type your full name.");
    if (args.signatureType === "drawn") {
      const data = args.signatureData ?? "";
      if (!data.startsWith("data:image/png;base64,") || data.length > 300_000) {
        throw new Error("Draw your signature in the box, or switch to typing it.");
      }
    }
    const now = Date.now();
    await ctx.db.patch(signer._id, {
      status: "signed",
      signedAt: now,
      signedName: name,
      signatureType: args.signatureType,
      signatureData: args.signatureType === "drawn" ? args.signatureData : undefined,
      userAgent: args.userAgent?.slice(0, 300),
      viewedAt: signer.viewedAt ?? now,
    });
    await logAudit(ctx, {
      actor: `${name} <${signer.email}>`,
      action: "signature.signed",
      targetType: "document",
      targetId: req.documentRef,
      detail: `${req.documentTitle} v${req.version}`,
    });

    const all = await ctx.db
      .query("signatureSigners")
      .withIndex("by_request", (q) => q.eq("requestId", req._id))
      .collect();
    const done = all.every((s) => (s._id === signer._id ? true : s.status === "signed"));
    const signedCount = all.filter((s) => s._id === signer._id || s.status === "signed").length;
    // Shows on the administrators' dashboard and in their notifications straight away.
    await ctx.db.insert("notifications", {
      title: `Signed and returned: ${req.documentTitle}`,
      body: done
        ? `${name} signed. Everyone has now signed; the signed copy is ready to view.`
        : `${name} signed. ${signedCount} of ${all.length} have signed so far.`,
      kind: "signature",
      link: `/signatures/${req._id}`,
      audienceRole: "ceo",
      readBy: [],
      createdAt: now,
    });
    await afterSigning(ctx, req, signer, done);
    await afterJoiningSignature(ctx, signer.email);
    if (done) {
      await ctx.db.patch(req._id, { status: "completed", completedAt: now });
      await logAudit(ctx, {
        actor: "Signature service",
        action: "signature.completed",
        targetType: "document",
        targetId: req.documentRef,
        detail: `${req.documentTitle} v${req.version} signed by ${all.length}`,
      });
      await ctx.scheduler.runAfter(0, internal.signatures.emailOutcome, { requestId: req._id });
    }
    return { completed: done };
  },
});

export const decline = mutation({
  args: { token: v.string(), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const found = await bySigner(ctx, args.token);
    if (!found) throw new Error("This signing link is not valid.");
    const { signer, req } = found;
    if (req.status !== "pending" || signer.status !== "pending") {
      throw new Error("This request is no longer open.");
    }
    const now = Date.now();
    await ctx.db.patch(signer._id, {
      status: "declined",
      declinedAt: now,
      declineReason: args.reason?.trim().slice(0, 1000) || undefined,
    });
    await ctx.db.patch(req._id, { status: "declined", completedAt: now, closedReason: `Declined by ${signer.name}` });
    await ctx.db.insert("notifications", {
      title: `Declined to sign: ${req.documentTitle}`,
      body: `${signer.name} declined to sign.${args.reason?.trim() ? ` Reason: ${args.reason.trim().slice(0, 200)}` : ""}`,
      kind: "signature",
      link: `/signatures/${req._id}`,
      audienceRole: "ceo",
      readBy: [],
      createdAt: now,
    });
    await logAudit(ctx, {
      actor: `${signer.name} <${signer.email}>`,
      action: "signature.declined",
      targetType: "document",
      targetId: req.documentRef,
      detail: req.documentTitle,
    });
    await ctx.scheduler.runAfter(0, internal.signatures.emailOutcome, { requestId: req._id });
    return { ok: true };
  },
});
