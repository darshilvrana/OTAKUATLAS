import "server-only";
import { redirect } from "next/navigation";
import { isAuthConfigured } from "@/lib/config/env";
import { evaluateAdminAccess, type AdminAccessDecision } from "./admin-policy";
import type { Permission } from "./permissions";
import { AuthError, getCurrentSession, type ActiveSession } from "./session";

export type AdminPageGate =
  | { state: "unconfigured" }
  | { state: "forbidden"; session: ActiveSession }
  | { state: "authorized"; session: ActiveSession };

/**
 * Server-side guard for every `/admin` page render.
 * - Unconfigured env -> honest setup screen (never leaks data or fakes access).
 * - Guest -> redirects to `/login?next=<target>`.
 * - Non-ADMIN/OWNER or inactive -> returns `forbidden` (never queries admin DB).
 */
export async function requireAdminPageSession(
  nextPath = "/admin",
  requiredPermission: Permission = "catalog:manage",
): Promise<AdminPageGate> {
  const configured = isAuthConfigured();
  if (!configured) {
    return { state: "unconfigured" };
  }

  const session = await getCurrentSession();
  const decision: AdminAccessDecision = evaluateAdminAccess(
    configured,
    session?.user ?? null,
    requiredPermission,
  );

  if (decision.state === "unauthenticated" || !session) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (decision.state === "forbidden") {
    return { state: "forbidden", session };
  }
  return { state: "authorized", session };
}

/**
 * Strict fail-closed server-side guard for every Admin Server Action and API
 * route handler. Throws `AuthError` (`503` / `401` / `403`) on denial.
 */
export async function requireAdminActionSession(
  requiredPermission: Permission = "catalog:manage",
): Promise<ActiveSession> {
  const configured = isAuthConfigured();
  if (!configured) {
    throw new AuthError(
      "AUTH_UNAVAILABLE",
      "Authentication and PostgreSQL must be configured before running admin actions.",
      503,
    );
  }

  const session = await getCurrentSession();
  const decision = evaluateAdminAccess(
    configured,
    session?.user ?? null,
    requiredPermission,
  );

  if (decision.state === "unauthenticated" || !session) {
    throw new AuthError("UNAUTHORIZED", "Sign in required.", 401);
  }
  if (decision.state === "forbidden") {
    throw new AuthError(
      "FORBIDDEN",
      "Administrator privileges are required for this action.",
      403,
    );
  }
  return session;
}
