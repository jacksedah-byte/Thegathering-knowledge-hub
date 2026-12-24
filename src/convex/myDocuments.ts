import { query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { canReadDocument, getViewer, type Viewer } from "./access";
import { signedPerson } from "./signerFacts";
import { findFields } from "../lib/merge-fields";
import { packForCapacity, ROLE_PACK_BY_KEY, ROLE_PACKS, type RolePack } from "../lib/role-packs";

/**
 * "My documents": what each person needs, worked out from their role and level.
 * The role comes from the role pack they signed for (their NDA and appointment) or,
 * before that, from the role on their profile, so a change of role changes the list.
 */

const RULES_REF = "TGC-POL-001";
const NDA_REF = "TGC-PACK-005";
const LEADERSHIP = ["admin", "ceo"];

type ItemStatus = "signed" | "to-sign" | "acknowledged" | "to-acknowledge" | "to-read" | "not-sent";

function packFor(roleKey: string | null | undefined, title: string | undefined): RolePack {
  return (roleKey && ROLE_PACK_BY_KEY[roleKey]) || packForCapacity(title) || ROLE_PACK_BY_KEY["team-member"] || ROLE_PACKS[0];
}

async function docByRef(ctx: QueryCtx, ref: string) {
  return ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", ref)).first();
}

/** Signature requests addressed to this email, with the request each belongs to. */
async function myRows(ctx: QueryCtx, email: string) {
  const rows = await ctx.db.query("signatureSigners").withIndex("by_email", (q) => q.eq("email", email)).collect();
  const out: { row: Doc<"signatureSigners">; req: Doc<"signatureRequests"> }[] = [];
  for (const row of rows) {
    const req = await ctx.db.get(row.requestId);
    if (req) out.push({ row, req });
  }
  return out;
}

/** True when it is this signer's turn: everyone before them in the signing order has signed. */
async function isTurn(ctx: QueryCtx, row: Doc<"signatureSigners">) {
  const all = await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", row.requestId)).collect();
  return all.filter((s) => s.order < row.order).every((s) => s.status === "signed");
}

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const email = (viewer.email || "").trim().toLowerCase();
    const facts = await signedPerson(ctx, email);
    const pack = packFor(facts.roleKey, viewer.title);
    const rows = await myRows(ctx, email);

    const acks = await ctx.db.query("acknowledgements").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).collect();
    const acked = new Set(acks.map((a) => a.documentId));

    // The newest request per document reference decides its status.
    const latestByRef = new Map<string, { row: Doc<"signatureSigners">; req: Doc<"signatureRequests"> }>();
    for (const r of rows.sort((a, b) => a.req.createdAt - b.req.createdAt)) {
      if (r.req.status === "cancelled") continue;
      latestByRef.set(r.req.documentRef, r);
    }

    async function item(ref: string, action: "sign" | "read") {
      const doc = await docByRef(ctx, ref);
      const visible = doc && canReadDocument(viewer as Viewer, doc, (viewer as Viewer).policy);
      const r = latestByRef.get(ref);
      let status: ItemStatus = "not-sent";
      let signUrl: string | null = null;
      let signedAt: number | null = null;
      if (r?.row.status === "signed") {
        status = "signed";
        signedAt = r.row.signedAt ?? null;
      } else if (r && r.row.status === "pending" && r.req.status === "pending") {
        status = "to-sign";
        signUrl = `/sign/${r.row.token}`;
      } else if (action === "read" && doc) {
        status = doc.requiresAck ? (acked.has(doc._id) ? "acknowledged" : "to-acknowledge") : "to-read";
      }
      return {
        ref,
        title: doc?.title ?? r?.req.documentTitle ?? ref,
        description: doc?.description ?? "",
        documentId: visible ? doc!._id : null,
        action,
        status,
        signUrl,
        signedAt,
        requestId: r ? r.req._id : null,
      };
    }

    const steps = [];
    for (const step of pack.steps) {
      if (step.key === "leaving" || step.key === "introduce") continue;
      const action = step.key === "sign" ? ("sign" as const) : ("read" as const);
      const items = [];
      for (const ref of step.refs) items.push(await item(ref, action));
      steps.push({ key: step.key, label: step.label.replace(/^\d+\s*·\s*/, ""), hint: step.hint, description: step.description, items });
    }

    // Anything else sent to them to sign that is not part of their role pack.
    const inPack = new Set(pack.steps.flatMap((s) => s.refs));
    const other = [];
    for (const [ref, r] of latestByRef) {
      if (inPack.has(ref)) continue;
      other.push({
        ref,
        title: r.req.documentTitle,
        status: r.row.status === "signed" ? ("signed" as const) : r.req.status === "pending" && r.row.status === "pending" ? ("to-sign" as const) : ("closed" as const),
        signUrl: r.row.status === "pending" && r.req.status === "pending" ? `/sign/${r.row.token}` : null,
        signedAt: r.row.signedAt ?? null,
        sentAt: r.req.createdAt,
      });
    }

    const rules = await item(RULES_REF, "read");
    const toSign = steps.flatMap((s) => s.items).filter((i) => i.status === "to-sign").length + other.filter((o) => o.status === "to-sign").length;
    return {
      name: viewer.name,
      email,
      role: { key: pack.key, label: pack.label, level: pack.group, summary: pack.summary, from: facts.roleKey ? "signed" : viewer.title ? "profile" : "default" },
      code: facts.code,
      ndaSignedAt: facts.ndaSignedAt,
      ndaSigned: !!facts.signedDates[NDA_REF] || facts.ndaSignedAt !== null,
      rules,
      steps,
      other: other.sort((a, b) => b.sentAt - a.sentAt),
      counts: { toSign },
    };
  },
});

/** Requests waiting for this person's signature, in order, where it is their turn. */
export const waitingForMe = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const email = (viewer.email || "").trim().toLowerCase();
    const out = [];
    for (const { row, req } of await myRows(ctx, email)) {
      if (row.status !== "pending" || req.status !== "pending") continue;
      if (!(await isTurn(ctx, row))) continue;
      const signers = await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", req._id)).collect();
      out.push({
        requestId: req._id,
        title: req.documentTitle,
        ref: req.documentRef,
        sentBy: req.createdBy,
        sentAt: req.createdAt,
        signUrl: `/sign/${row.token}`,
        others: signers.filter((s) => s._id !== row._id).map((s) => ({ name: s.name, status: s.status })),
      });
    }
    return out.sort((a, b) => a.sentAt - b.sentAt);
  },
});

/**
 * For leadership: every document people sign that also carries the company's signature,
 * with how many copies are waiting for the company to sign and how many are complete.
 */
export const companySignatures = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !LEADERSHIP.includes(viewer.role)) return null;
    const email = (viewer.email || "").trim().toLowerCase();
    const refs = new Map<string, string[]>();
    for (const p of ROLE_PACKS) {
      for (const s of p.steps) {
        if (s.key !== "sign" && s.key !== "leaving") continue;
        for (const ref of s.refs) refs.set(ref, [...(refs.get(ref) ?? []), p.label]);
      }
    }
    const out = [];
    for (const [ref, roles] of refs) {
      const doc = await docByRef(ctx, ref);
      if (!doc) continue;
      const fields = findFields(doc.content ?? "");
      const companySigns = fields.some((f) => f.party?.who === "sender");
      const reqs = await ctx.db.query("signatureRequests").withIndex("by_document", (q) => q.eq("documentId", doc._id)).collect();
      let waitingForYou = 0, waitingForOthers = 0, completed = 0;
      for (const req of reqs) {
        if (req.status === "completed") { completed++; continue; }
        if (req.status !== "pending") continue;
        const signers = await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", req._id)).collect();
        if (signers.some((s) => s.email === email && s.status === "pending")) waitingForYou++;
        else waitingForOthers++;
      }
      out.push({ ref, title: doc.title, documentId: doc._id, companySigns, roles: [...new Set(roles)], waitingForYou, waitingForOthers, completed });
    }
    return out.sort((a, b) => b.waitingForYou - a.waitingForYou || Number(b.companySigns) - Number(a.companySigns) || a.ref.localeCompare(b.ref));
  },
});
