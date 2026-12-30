"use client";

import { createAuthClient } from "better-auth/react";

/**
 * Browser-side Better Auth client communicating strictly with same-origin
 * `/api/auth/*` endpoints using HttpOnly cookies. Zero secrets in client code.
 */
export const authClient = createAuthClient({
  basePath: "/api/auth",
});

export const { useSession, signIn, signUp, signOut } = authClient;
