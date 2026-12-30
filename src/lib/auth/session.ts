import "server-only";
import { headers } from "next/headers";
import { isAuthConfigured } from "@/lib/config/env";
import {
  hasPermission,
  hasRole,
  isActiveAccount,
  isValidRole,
  isValidUserStatus,
  type Permission,
  type UserRole,
  type UserStatus,
} from "./permissions";
import { getAuth } from "./server";

export class AuthError extends Error {
  readonly status: 401 | 403 | 503;
  readonly code: "UNAUTHORIZED" | "FORBIDDEN" | "AUTH_UNAVAILABLE";

  constructor(
    code: "UNAUTHORIZED" | "FORBIDDEN" | "AUTH_UNAVAILABLE",
    message: string,
    status: 401 | 403 | 503,
  ) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
  status: UserStatus;
  lastLoginAt: Date | null;
}

export interface ActiveSession {
  sessionId: string;
  expiresAt: Date;
  user: AuthenticatedUser;
}

/**
 * Safely returns the current verified session, or `null` when auth is not
 * configured, the visitor is a guest, or the account is inactive/suspended.
 * Public discovery routes must never fail when this returns `null`.
 */
export async function getCurrentSession(): Promise<ActiveSession | null> {
  if (!isAuthConfigured()) return null;

  try {
    const auth = getAuth();
    const hdrs = await headers();
    const result = await auth.api.getSession({ headers: hdrs });
    if (!result?.session || !result.user) return null;

    const rawUser = result.user as Record<string, unknown>;
    const role = isValidRole(rawUser.role) ? rawUser.role : "USER";
    const status = isValidUserStatus(rawUser.status)
      ? rawUser.status
      : "DISABLED";

    if (!isActiveAccount(status)) return null;

    return {
      sessionId: result.session.id,
      expiresAt: new Date(result.session.expiresAt),
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        emailVerified: Boolean(result.user.emailVerified),
        image: result.user.image ?? null,
        role,
        status,
        lastLoginAt:
          rawUser.lastLoginAt instanceof Date
            ? rawUser.lastLoginAt
            : typeof rawUser.lastLoginAt === "string"
              ? new Date(rawUser.lastLoginAt)
              : null,
      },
    };
  } catch (error) {
    console.error(
      "[auth:session] Unable to read session:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  return (await getCurrentSession())?.user ?? null;
}

export async function requireAuth(): Promise<ActiveSession> {
  if (!isAuthConfigured()) {
    throw new AuthError(
      "AUTH_UNAVAILABLE",
      "Authentication service is not configured.",
      503,
    );
  }
  const session = await getCurrentSession();
  if (!session) {
    throw new AuthError("UNAUTHORIZED", "Authentication required.", 401);
  }
  return session;
}

export async function requireRole(
  requiredRole: UserRole,
): Promise<ActiveSession> {
  const session = await requireAuth();
  if (!hasRole(session.user.role, requiredRole, session.user.status)) {
    throw new AuthError("FORBIDDEN", "Insufficient role privileges.", 403);
  }
  return session;
}

export async function requirePermission(
  permission: Permission,
): Promise<ActiveSession> {
  const session = await requireAuth();
  if (!hasPermission(session.user.role, permission, session.user.status)) {
    throw new AuthError("FORBIDDEN", "Insufficient permissions.", 403);
  }
  return session;
}
