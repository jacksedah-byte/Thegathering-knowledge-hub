import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { cellFor, loadPolicy, type Policy } from "./policy";

export type Viewer = {
  userId: Id<"users">;
  name: string;
  email: string;
  role: string;
  title: string;
  department: string;
  notificationMutes: string[];
  /** The access policy in force, loaded once per request. */
  policy: Policy;
};

/** Resolve the signed-in institutional member, or null. */
export async function getViewer(
  ctx: QueryCtx | MutationCtx,
): Promise<Viewer | null> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;
  const user = await ctx.db.get(userId);
  if (!user) return null;
  if (user.accessRevoked) return null;
  // An account with no role has not been let in yet (see accounts.ensureProfile).
  if (!user.role) return null;
  const raw = user.role as string;
  const role = raw === "user" || raw === "member" ? "collaborator" : raw;
  return {
    userId,
    name: user.name ?? user.email ?? "Institutional member",
    email: user.email ?? "",
    role,
    title: user.title ?? "",
    department: user.department ?? "",
    notificationMutes: user.notificationMutes ?? [],
    policy: await loadPolicy(ctx),
  };
}

export const PRIVILEGED_ROLES = ["admin", "ceo"];

/** Functional lead roles: each owns an area of the library. */
export const FUNCTIONAL_ROLES = ["finance", "comms", "partnerships"];

/** Document categories each functional role owns, including restricted records. */
export const FUNCTION_AREAS: Record<string, string[]> = {
  finance: ["finance"],
  comms: ["communications"],
  partnerships: ["partnerships", "contracts"],
};
export const REVIEW_ROLES = ["admin", "ceo", "ops", "lead"];
export const PUBLISH_ROLES = ["admin", "ceo", "ops"];

export function isPrivileged(role: string) {
  return PRIVILEGED_ROLES.includes(role);
}

/**
 * Document-level access rules. Enforced on the server for every read, edit,
 * delete, download, search result and AI retrieval — never only in the
 * interface. The Super Administrator always has full access; everyone else
 * follows the access policy set in Administration > Access levels.
 */
export function canReadDocument(
  role: string,
  doc: {
    classification: string;
    category: string;
    accessRoles?: string[];
    owner?: string;
  },
  policy?: Policy,
): boolean {
  if (role === "admin") return true;

  // A document shared with named roles is visible to those roles only.
  const grants = doc.accessRoles ?? [];
  if (grants.length > 0) return grants.includes(role) || role === "ceo";

  // Functional leads always see their own area's records.
  const area = FUNCTION_AREAS[role];
  if (area && area.includes(doc.category)) return true;

  // Volunteers only ever see volunteer-facing material.
  if (role === "volunteer" && !["knowledge", "templates", "policies", "onboarding"].includes(doc.category)) {
    return false;
  }
  return cellFor(policy, role, doc.classification).read;
}

/** May this role change the document (new versions, files, submitting it)? */
export function canEditDocument(
  role: string,
  doc: { classification: string; category: string; accessRoles?: string[]; editRestricted?: boolean; editors?: Id<"users">[] },
  policy?: Policy,
  userId?: Id<"users">,
): boolean {
  if (role === "admin") return true;
  // Editing limited to named people by the Super Administrator.
  if (doc.editRestricted) return Boolean(userId && (doc.editors ?? []).includes(userId));
  if (!canReadDocument(role, doc, policy)) return false;
  const area = FUNCTION_AREAS[role];
  if (area && area.includes(doc.category)) return true;
  return cellFor(policy, role, doc.classification).edit;
}

/** May this role create a document at this classification level? */
export function canCreateAt(role: string, classification: string, policy?: Policy): boolean {
  if (role === "admin") return true;
  return cellFor(policy, role, classification).edit;
}

/** May this role permanently delete the document? */
export function canDeleteDocument(
  role: string,
  doc: { classification: string; category: string; accessRoles?: string[] },
  policy?: Policy,
): boolean {
  if (role === "admin") return true;
  if (!canReadDocument(role, doc, policy)) return false;
  return cellFor(policy, role, doc.classification).delete;
}

export function canContribute(role: string) {
  return ["admin", "ceo", "ops", "lead", "manager", "collaborator", ...FUNCTIONAL_ROLES].includes(role);
}

export function canReview(role: string) {
  return REVIEW_ROLES.includes(role);
}

export function canPublish(role: string) {
  return PUBLISH_ROLES.includes(role);
}

export function canManageAdmin(role: string) {
  return role === "admin";
}

export async function logAudit(
  ctx: MutationCtx,
  entry: {
    actor: string;
    actorId?: Id<"users">;
    action: string;
    targetType: string;
    targetId?: string;
    detail?: string;
  },
) {
  await ctx.db.insert("auditLogs", { ...entry, createdAt: Date.now() });
}

export type DocumentRecord = Doc<"documents">;
