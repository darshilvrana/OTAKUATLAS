import { hasPermission, type Permission, type UserRole, type UserStatus } from "./permissions";

export interface MinimalSessionActor {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export type AdminAccessDecision =
  | { state: "unconfigured" }
  | { state: "unauthenticated" }
  | { state: "forbidden"; actor: MinimalSessionActor }
  | { state: "authorized"; actor: MinimalSessionActor };

/**
 * Pure policy evaluation for admin routes, Server Actions, and API endpoints.
 * Defaults to least privilege and fails closed for non-ACTIVE accounts or
 * roles lacking the requested capability (only ADMIN/OWNER hold `catalog:manage`
 * and `audit:read`).
 */
export function evaluateAdminAccess(
  authConfigured: boolean,
  actor: MinimalSessionActor | null,
  requiredPermission: Permission = "catalog:manage",
): AdminAccessDecision {
  if (!authConfigured) return { state: "unconfigured" };
  if (!actor) return { state: "unauthenticated" };
  if (!hasPermission(actor.role, requiredPermission, actor.status)) {
    return { state: "forbidden", actor };
  }
  return { state: "authorized", actor };
}
