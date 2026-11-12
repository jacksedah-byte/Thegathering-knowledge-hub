import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

export type Viewer = {
  userId: Id<"users">;
  name: string;
  email: string;
  role: string;
  title: string;
  department: string;
  notificationMutes: string[];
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
  const raw = (user.role as string | undefined) ?? "collaborator";
  const role = raw === "user" || raw === "member" ? "collaborator" : raw;
  return {
    userId,
    name: user.name ?? user.email ?? "Institutional member",
    email: user.email ?? "",
    role,
    title: user.title ?? "",
    department: user.department ?? "",
    notificationMutes: user.notificationMutes ?? [],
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
 * Document-level access rule. Enforced on the server for every read, download,
 * search result and AI retrieval — never only in the interface.
 */
export function canReadDocument(
  role: string,
  doc: {
    classification: string;
    category: string;
    accessRoles?: string[];
    owner?: string;
  },
): boolean {
  if (isPrivileged(role)) return true;

  const grants = doc.accessRoles ?? [];
  if (grants.length > 0) return grants.includes(role);

  // Functional leads see their own area's restricted records.
  const area = FUNCTION_AREAS[role];
  if (area && area.includes(doc.category)) return true;

  if (doc.classification === "restricted") return false;
  if (doc.classification === "confidential") {
    return ["ops", "lead", "manager", ...FUNCTIONAL_ROLES].includes(role);
  }
  if (role === "partner") return false;
  if (role === "volunteer") {
    return ["knowledge", "templates", "policies", "onboarding"].includes(doc.category);
  }
  return true;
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
