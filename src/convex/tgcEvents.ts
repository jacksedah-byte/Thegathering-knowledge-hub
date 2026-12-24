/**
 * What the Knowledge Hub tells GatherOS (and Social Studio, where it concerns them) when things happen here. Called from the places where
 * those things happen (signing, publishing); delivery is through the outbox in tgc.ts.
 */
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { emit } from "./tgc";
import { siteUrl } from "./emails";
import { packForCapacity, ROLE_PACK_BY_KEY } from "../lib/role-packs";
import { personCode } from "../lib/person-code";

/** Who hears about new people: GatherOS always, and Social Studio so team accounts carry role and reference. */
const PEOPLE_TO = ["os", "social"];
/** Documents Social Studio's team needs to see (brand, social media, communications, marketing, media). */
const FOR_STUDIO = /brand|social|communicat|marketing|media|press|photo|content|logo|visual identity/i;

const NDA_REF = "TGC-PACK-005";
/** Signed documents that belong in GatherOS's contracts register. */
const AGREEMENT = /^TGC-(CON-\d+|PACK-005|PPL-0(08|12|13|14|30|31|36)|QMS-00[14]|EVT-01[34])$/;

/** After someone signs: NDA signed, onboarding finished, agreement fully signed. */
export async function afterSigning(ctx: MutationCtx, req: Doc<"signatureRequests">, signer: Doc<"signatureSigners">, done: boolean) {
  const base = siteUrl();
  const email = signer.email.toLowerCase();
  const pack = (signer.roleKey && ROLE_PACK_BY_KEY[signer.roleKey]) || packForCapacity(signer.capacity);
  if (req.documentRef === NDA_REF) {
    const signedAt = Date.now();
    await emit(ctx, PEOPLE_TO, "person.nda_signed", { email, name: signer.signedName || signer.name, roleKey: pack?.key ?? null, roleLabel: pack?.label ?? signer.capacity ?? null, group: pack?.group ?? null, code: personCode(email, signedAt), signedAt, url: `${base}/signatures?tab=starters` });
  }
  // Onboarding is finished once everything sent to sign in their latest starter pack is signed.
  const starter = await ctx.db.query("starterPacks").withIndex("by_email", (q) => q.eq("email", email)).order("desc").first();
  if (starter) {
    const toSign = starter.documents.filter((d) => d.action === "sign").map((d) => d.ref);
    if (toSign.includes(req.documentRef)) {
      const mine = await ctx.db.query("signatureSigners").withIndex("by_email", (q) => q.eq("email", email)).collect();
      const signedRefs = new Set<string>([req.documentRef]);
      for (const s of mine) {
        if (s.status !== "signed") continue;
        const r = await ctx.db.get(s.requestId);
        if (r) signedRefs.add(r.documentRef);
      }
      if (toSign.every((ref) => signedRefs.has(ref))) {
        await emit(ctx, PEOPLE_TO, "person.onboarded", { email, name: starter.name, roleKey: starter.roleKey, roleLabel: ROLE_PACK_BY_KEY[starter.roleKey]?.label ?? null, onboardedAt: Date.now() });
        const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
        if (user && !user.onboardedAt) await ctx.db.patch(user._id, { onboardedAt: Date.now() });
      }
    }
  }
  if (done && AGREEMENT.test(req.documentRef)) {
    const signers = await ctx.db.query("signatureSigners").withIndex("by_request", (q) => q.eq("requestId", req._id)).collect();
    await emit(ctx, "os", "agreement.signed", {
      requestId: req._id,
      ref: req.documentRef,
      title: req.documentTitle,
      version: req.version,
      completedAt: Date.now(),
      sentBy: req.createdBy,
      parties: signers.map((s) => ({ name: s.signedName || s.name, email: s.email, capacity: s.capacity ?? null })),
      fields: req.fields ?? [],
      url: `${base}/signatures/${req._id}`,
    });
  }
}

/** When a document is published: GatherOS shows it on the department's page and tracks acknowledgements. */
export async function afterPublishing(ctx: MutationCtx, doc: Doc<"documents">) {
  const forStudio = FOR_STUDIO.test([doc.title, doc.department, doc.category].filter(Boolean).join(" "));
  await emit(ctx, forStudio ? ["os", "social"] : "os", "document.published", { ref: doc.ref, title: doc.title, department: doc.department, category: doc.category, version: doc.version, requiresAck: Boolean(doc.requiresAck), url: `${siteUrl()}/documents/${doc._id}` });
}
