import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { getViewer } from "./access";

/** Who may see the record of sent emails: the people who can send documents. */
export const MAIL_READERS = ["admin", "ceo", "ops", "partnerships", "lead"];

const doc = v.object({ ref: v.string(), title: v.string(), action: v.union(v.literal("sign"), v.literal("read")) });

export const record = internalMutation({
  args: {
    kind: v.union(v.literal("signature"), v.literal("reminder"), v.literal("pack"), v.literal("starter-pack")),
    toName: v.string(),
    toEmail: v.string(),
    subject: v.string(),
    sentBy: v.string(),
    sentById: v.optional(v.id("users")),
    error: v.optional(v.string()),
    documents: v.array(doc),
    packLabel: v.optional(v.string()),
    signerId: v.optional(v.id("signatureSigners")),
    signerIds: v.optional(v.array(v.id("signatureSigners"))),
    requestId: v.optional(v.id("signatureRequests")),
  },
  handler: async (ctx, a) => {
    const { error, ...rest } = a;
    await ctx.db.insert("sentEmails", { ...rest, sentAt: Date.now(), status: error ? "failed" : "sent", error });
  },
});

/**
 * Every email sent through the Hub, newest first. Signature emails sent before this
 * record existed are worked out from the signature requests themselves.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !MAIL_READERS.includes(viewer.role)) return null;
    const logged = await ctx.db.query("sentEmails").withIndex("by_sent").order("desc").take(1000);
    const loggedSigners = new Set<string>(logged.flatMap((e) => [e.signerId, ...(e.signerIds ?? [])]).filter((x): x is NonNullable<typeof x> => Boolean(x)).map(String));
    const rows = logged.map((e) => ({
      id: e._id as string,
      kind: e.kind,
      toName: e.toName,
      toEmail: e.toEmail,
      subject: e.subject,
      sentBy: e.sentBy,
      sentAt: e.sentAt,
      status: e.status,
      error: e.error ?? null,
      documents: e.documents,
      packLabel: e.packLabel ?? null,
      requestId: (e.requestId as string | undefined) ?? null,
      signed: null as boolean | null,
      /** A pack with documents to read can be forwarded to another person from the Hub. */
      canForward: e.kind === "pack" && e.status === "sent" && e.documents.some((d) => d.action === "read"),
    }));
    // Signature emails from before the log, and the current state of every signature email.
    const signers = await ctx.db.query("signatureSigners").order("desc").take(2000);
    const statusBySigner = new Map(signers.map((s) => [s._id as string, s.status]));
    for (const e of logged) {
      if (!e.signerId) continue;
      const row = rows.find((r) => r.id === (e._id as string));
      if (row) row.signed = statusBySigner.get(e.signerId as string) === "signed";
    }
    for (const s of signers) {
      if (!s.emailedAt || loggedSigners.has(String(s._id))) continue;
      const req = await ctx.db.get(s.requestId);
      if (!req) continue;
      rows.push({
        id: s._id as string,
        kind: "signature",
        toName: s.name,
        toEmail: s.email,
        subject: `Please sign: ${req.documentTitle}`,
        sentBy: req.createdBy,
        sentAt: s.emailedAt,
        status: "sent",
        error: null,
        documents: [{ ref: req.documentRef, title: req.documentTitle, action: "sign" }],
        packLabel: null,
        requestId: req._id as string,
        signed: s.status === "signed",
        canForward: false,
      });
    }
    return rows.sort((a, b) => b.sentAt - a.sentAt);
  },
});
