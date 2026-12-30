import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  accounts,
  rateLimits,
  sessions,
  users,
  verifications,
} from "@/db/schema";
import {
  getServerEnv,
  isAuthConfigured,
  isEmailDeliveryConfigured,
} from "@/lib/config/env";
import { isActiveAccount, SAFE_REGISTRATION_ROLE } from "./permissions";

function createAuthInstance() {
  if (!isAuthConfigured()) {
    throw new Error(
      "Authentication is not configured. Set DATABASE_URL and AUTH_SECRET (>= 32 chars).",
    );
  }

  const env = getServerEnv();
  const db = getDb();
  const baseURL = env.AUTH_URL ?? env.NEXT_PUBLIC_SITE_URL;
  const isProduction = env.NODE_ENV === "production";

  const socialProviders: NonNullable<
    Parameters<typeof betterAuth>[0]["socialProviders"]
  > = {};

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }
  if (env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET) {
    socialProviders.discord = {
      clientId: env.DISCORD_CLIENT_ID,
      clientSecret: env.DISCORD_CLIENT_SECRET,
    };
  }

  return betterAuth({
    appName: "OtakuAtlas",
    baseURL,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        rateLimit: rateLimits,
      },
    }),
    socialProviders,
    plugins: [nextCookies()],
    advanced: {
      database: {
        generateId: "uuid",
      },
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      },
    },
    verification: {
      // SHA-256 hashes verification/reset identifiers at rest in PostgreSQL.
      storeIdentifier: "hashed",
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // Rotate/refresh daily
      freshAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 300, max: 5 },
        "/request-password-reset": { window: 300, max: 5 },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: false,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword() {
        if (!isEmailDeliveryConfigured()) {
          // Never claim email delivery succeeded or log sensitive reset tokens.
          console.warn(
            "[auth] Password reset requested, but EMAIL_PROVIDER_API_KEY / EMAIL_FROM are not configured.",
          );
          return;
        }
        // Wire concrete email SDK here once a transactional provider is chosen.
        console.warn(
          "[auth] Email provider credentials are set, but no concrete mail adapter is wired yet.",
        );
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      async sendVerificationEmail() {
        if (!isEmailDeliveryConfigured()) {
          console.warn(
            "[auth] Verification email requested, but EMAIL_PROVIDER_API_KEY / EMAIL_FROM are not configured.",
          );
          return;
        }
        console.warn(
          "[auth] Email provider credentials are set, but no concrete mail adapter is wired yet.",
        );
      },
    },
    user: {
      additionalFields: {
        emailNormalized: {
          type: "string",
          required: false,
          input: false,
          returned: false,
        },
        role: {
          type: "string",
          required: false,
          defaultValue: SAFE_REGISTRATION_ROLE,
          input: false,
          returned: true,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "ACTIVE",
          input: false,
          returned: true,
        },
        lastLoginAt: {
          type: "date",
          required: false,
          input: false,
          returned: true,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              email: user.email.trim(),
              emailNormalized: user.email.trim().toLowerCase(),
              // Force least-privilege role & ACTIVE status regardless of client input.
              role: SAFE_REGISTRATION_ROLE,
              status: "ACTIVE",
            },
          }),
        },
        update: {
          before: async (user) => {
            if (typeof user.email === "string") {
              return {
                data: {
                  ...user,
                  emailNormalized: user.email.trim().toLowerCase(),
                },
              };
            }
            return { data: user };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const [row] = await db
              .select({ status: users.status })
              .from(users)
              .where(eq(users.id, session.userId))
              .limit(1);

            if (!row || !isActiveAccount(row.status)) {
              throw new APIError("FORBIDDEN", {
                message: "This account is not permitted to sign in.",
              });
            }
          },
          after: async (session) => {
            await db
              .update(users)
              .set({ lastLoginAt: new Date(), updatedAt: new Date() })
              .where(eq(users.id, session.userId));
          },
        },
      },
    },
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;

declare global {
  var __otakuAtlasAuth: AuthInstance | undefined;
}

/**
 * Lazy singleton Better Auth instance. Never initializes during `next build`
 * when `DATABASE_URL` or `AUTH_SECRET` is absent.
 */
export function getAuth(): AuthInstance {
  if (!globalThis.__otakuAtlasAuth) {
    globalThis.__otakuAtlasAuth = createAuthInstance();
  }
  return globalThis.__otakuAtlasAuth;
}
