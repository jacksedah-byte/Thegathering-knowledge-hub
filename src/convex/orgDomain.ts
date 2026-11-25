/**
 * The Hub is for company email addresses. Only @thegatheringandco.online addresses can sign in,
 * unless the Super Administrator has allowed a particular outside address. The two owner
 * addresses are always the Super Administrator.
 */
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

export const ORG_DOMAIN = "thegatheringandco.online";
export const OWNER_EMAILS = [`jack@${ORG_DOMAIN}`, `admin@${ORG_DOMAIN}`];

export const normEmail = (email: string | undefined | null) => (email ?? "").trim().toLowerCase();
export const isOrgEmail = (email: string | undefined | null) => normEmail(email).endsWith(`@${ORG_DOMAIN}`);
export const isOwnerEmail = (email: string | undefined | null) => OWNER_EMAILS.includes(normEmail(email));

/** Has either owner address signed in yet? Until one has, an existing administrator on another address keeps access, so nobody is locked out. */
export async function ownerAccountExists(ctx: QueryCtx | MutationCtx) {
  for (const email of OWNER_EMAILS) {
    const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
    if (user?.role === "admin" && !user.accessRevoked) return true;
  }
  return false;
}

/** May this account use the Hub, judged by its email address alone? */
export async function addressMayEnter(ctx: QueryCtx | MutationCtx, user: Doc<"users">) {
  if (isOrgEmail(user.email)) return true;
  if (user.externalAllowed) return true;
  if (user.role === "admin") return !(await ownerAccountExists(ctx));
  return false;
}
