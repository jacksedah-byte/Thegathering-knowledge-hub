/** The details a person gave when they signed their latest document, by email. */
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { ROLE_PACK_BY_KEY } from "../lib/role-packs";

export type SignedPerson = {
  name: string;
  email: string;
  title: string;
  signedAt: number | null;
  /** True when the person has signed at least one document in the Hub. */
  signed: boolean;
  /** The date this person signed each document, keyed by document reference. */
  signedDates: Record<string, number>;
};

export async function signedPerson(ctx: QueryCtx | MutationCtx, email: string): Promise<SignedPerson> {
  const address = email.trim().toLowerCase();
  if (!address) return { name: "", email: address, title: "", signedAt: null, signed: false, signedDates: {} };
  const rows = await ctx.db
    .query("signatureSigners")
    .withIndex("by_email", (q) => q.eq("email", address))
    .collect();
  const signed = rows
    .filter((r) => r.status === "signed" && r.signedAt)
    .sort((a, b) => (b.signedAt ?? 0) - (a.signedAt ?? 0));
  if (signed.length === 0) return { name: "", email: address, title: "", signedAt: null, signed: false, signedDates: {} };
  const s = signed[0];
  const title = s.capacity?.trim() || (s.roleKey ? ROLE_PACK_BY_KEY[s.roleKey]?.label ?? "" : "");
  const signedDates: Record<string, number> = {};
  for (const row of signed) {
    const req = await ctx.db.get(row.requestId);
    if (req && row.signedAt && !signedDates[req.documentRef]) signedDates[req.documentRef] = row.signedAt;
  }
  return {
    name: (s.signedName || s.name).trim(),
    email: address,
    title,
    signedAt: s.signedAt ?? null,
    signed: true,
    signedDates,
  };
}
