/**
 * Server-enforced RBAC roles and permission matrix for OtakuAtlas (General).
 * Pure module safe for unit testing and reuse across route handlers/services.
 */

export const USER_ROLES = ["USER", "MODERATOR", "ADMIN", "OWNER"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["ACTIVE", "SUSPENDED", "DISABLED"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const SAFE_REGISTRATION_ROLE: UserRole = "USER";

const ROLE_RANK: Record<UserRole, number> = {
  USER: 0,
  MODERATOR: 1,
  ADMIN: 2,
  OWNER: 3,
};

export const PERMISSIONS = [
  "catalog:read_public",
  "account:read_own",
  "account:update_own",
  "submission:moderate",
  "catalog:manage",
  "audit:read",
  "users:manage",
  "roles:assign",
  "system:owner",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  USER: new Set(["catalog:read_public", "account:read_own", "account:update_own"]),
  MODERATOR: new Set([
    "catalog:read_public",
    "account:read_own",
    "account:update_own",
    "submission:moderate",
  ]),
  ADMIN: new Set([
    "catalog:read_public",
    "account:read_own",
    "account:update_own",
    "submission:moderate",
    "catalog:manage",
    "audit:read",
    "users:manage",
  ]),
  OWNER: new Set(PERMISSIONS),
};

export function isValidRole(value: unknown): value is UserRole {
  return typeof value === "string" && USER_ROLES.includes(value as UserRole);
}

export function isValidUserStatus(value: unknown): value is UserStatus {
  return (
    typeof value === "string" && USER_STATUSES.includes(value as UserStatus)
  );
}

export function isActiveAccount(status: unknown): boolean {
  return status === "ACTIVE";
}

export function isPrivilegedRole(role: UserRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK.MODERATOR;
}

/**
 * Checks whether `actualRole` meets or exceeds `requiredRole` in the RBAC
 * hierarchy. Unknown/missing roles always return false (fail closed).
 */
export function hasRole(
  actualRole: unknown,
  requiredRole: UserRole,
  accountStatus: unknown = "ACTIVE",
): boolean {
  if (!isActiveAccount(accountStatus)) return false;
  if (!isValidRole(actualRole)) return false;
  return ROLE_RANK[actualRole] >= ROLE_RANK[requiredRole];
}

/**
 * Checks whether a role grants a specific capability while enforcing that the
 * account itself is ACTIVE.
 */
export function hasPermission(
  actualRole: unknown,
  permission: Permission,
  accountStatus: unknown = "ACTIVE",
): boolean {
  if (!isActiveAccount(accountStatus)) return false;
  if (!isValidRole(actualRole)) return false;
  return ROLE_PERMISSIONS[actualRole].has(permission);
}

/**
 * Guards role assignment operations:
 * - Only OWNER may assign ADMIN or OWNER roles or modify another OWNER.
 * - ADMIN may only manage USER / MODERATOR roles.
 * - USER and MODERATOR may never assign roles.
 */
export function canAssignRole(
  actorRole: unknown,
  actorStatus: unknown,
  targetRole: UserRole,
): boolean {
  if (!isActiveAccount(actorStatus) || !isValidRole(actorRole)) return false;
  if (actorRole === "OWNER") return true;
  if (actorRole === "ADMIN") {
    return targetRole === "USER" || targetRole === "MODERATOR";
  }
  return false;
}
