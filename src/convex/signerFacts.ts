/** The details a person gave when they signed their latest document, by email. */
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { ROLE_PACK_BY_KEY } from "../lib/role-packs";
import { personCode } from "../lib/person-code";

export type SignedPerson = {
  name: string;
  email: string;
  title: string;
  signedAt: number | null;
  /** True when the person has signed at least one document in the Hub. */
  signed: boolean;
  /** The date this person signed each document, keyed by document reference. */
  signedDates: Record<string, number>;
  /** When they signed their non-disclosure and confidentiality agreement, if they have. */
  ndaSignedAt: number | null;
  /** The role pack they signed for most recently (see lib/role-packs). */
  roleKey: string | null;
  /** Their reference code on documents (see lib/person-code). */
  code: string;
};

const NDA_REF = "TGC-PACK-005";

export async function signedPerson(ctx: QueryCtx | MutationCtx, email: string): Promise<SignedPerson> {
  const address = email.trim().toLowerCase();
  const empty = { name: "", email: address, title: "", signedAt: null, signed: false, signedDates: {}, ndaSignedAt: null, roleKey: null, code: personCode(address) };
  if (!address) return { ...empty, code: "" };
  const rows = await ctx.db
    .query("signatureSigners")
    .withIndex("by_email", (q) => q.eq("email", address))
    .collect();
  const signed = rows
    .filter((r) => r.status === "signed" && r.signedAt)
    .sort((a, b) => (b.signedAt ?? 0) - (a.signedAt ?? 0));
  if (signed.length === 0) return empty;
  const s = signed[0];
  const title = s.capacity?.trim() || (s.roleKey ? ROLE_PACK_BY_KEY[s.roleKey]?.label ?? "" : "");
  const signedDates: Record<string, number> = {};
  let ndaSignedAt: number | null = null;
  for (const row of signed) {
    const req = await ctx.db.get(row.requestId);
    if (req && row.signedAt && !signedDates[req.documentRef]) signedDates[req.documentRef] = row.signedAt;
    // The earliest NDA they signed is the start of their engagement.
    if (req && row.signedAt && (req.documentRef === NDA_REF || /non-?disclosure|confidentiality agreement/i.test(req.documentTitle))) {
      ndaSignedAt = ndaSignedAt === null ? row.signedAt : Math.min(ndaSignedAt, row.signedAt);
    }
  }
  const roleKey = signed.find((r) => r.roleKey)?.roleKey ?? null;
  return {
    name: (s.signedName || s.name).trim(),
    email: address,
    title,
    signedAt: s.signedAt ?? null,
    signed: true,
    signedDates,
    ndaSignedAt,
    roleKey,
    code: personCode(address, ndaSignedAt),
  };
}
