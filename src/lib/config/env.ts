import "server-only";
import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value.startsWith("postgres://") || value.startsWith("postgresql://"),
    { message: "DATABASE_URL must start with postgres:// or postgresql://" },
  );

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_PRODUCT_SCOPE: z.literal("general").default("general"),
  DATABASE_URL: postgresUrlSchema.optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(30).default(5),
  DATABASE_SSL_MODE: z.enum(["auto", "require", "disable"]).default("auto"),
  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET must be at least 32 characters.")
    .optional(),
  AUTH_URL: z.url().optional(),
  EMAIL_PROVIDER_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.email().optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  DISCORD_CLIENT_ID: z.string().min(1).optional(),
  DISCORD_CLIENT_SECRET: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

function emptyToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Parses and caches server-only environment variables.
 * Never import this module from Client Components.
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_PRODUCT_SCOPE: process.env.NEXT_PUBLIC_PRODUCT_SCOPE,
    DATABASE_URL: emptyToUndefined(process.env.DATABASE_URL),
    DATABASE_POOL_MAX: emptyToUndefined(process.env.DATABASE_POOL_MAX),
    DATABASE_SSL_MODE: emptyToUndefined(process.env.DATABASE_SSL_MODE),
    AUTH_SECRET: emptyToUndefined(process.env.AUTH_SECRET),
    AUTH_URL: emptyToUndefined(process.env.AUTH_URL),
    EMAIL_PROVIDER_API_KEY: emptyToUndefined(process.env.EMAIL_PROVIDER_API_KEY),
    EMAIL_FROM: emptyToUndefined(process.env.EMAIL_FROM),
    GOOGLE_CLIENT_ID: emptyToUndefined(process.env.GOOGLE_CLIENT_ID),
    GOOGLE_CLIENT_SECRET: emptyToUndefined(process.env.GOOGLE_CLIENT_SECRET),
    DISCORD_CLIENT_ID: emptyToUndefined(process.env.DISCORD_CLIENT_ID),
    DISCORD_CLIENT_SECRET: emptyToUndefined(process.env.DISCORD_CLIENT_SECRET),
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration: ${z.prettifyError(parsed.error)}`,
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Safe boolean check used to gate optional DB queries during builds or
 * environments where PostgreSQL has not yet been provisioned.
 */
export function isDatabaseConfigured(): boolean {
  const raw = process.env.DATABASE_URL?.trim();
  return Boolean(
    raw && (raw.startsWith("postgres://") || raw.startsWith("postgresql://")),
  );
}

/**
 * Safe boolean check confirming both PostgreSQL and a strong AUTH_SECRET
 * (>= 32 chars) are configured before enabling authentication routes.
 */
export function isAuthConfigured(): boolean {
  const secret = process.env.AUTH_SECRET?.trim();
  return Boolean(isDatabaseConfigured() && secret && secret.length >= 32);
}

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(
    emptyToUndefined(process.env.EMAIL_PROVIDER_API_KEY) &&
      emptyToUndefined(process.env.EMAIL_FROM),
  );
}

export function getConfiguredOAuthProviders(): {
  google: boolean;
  discord: boolean;
} {
  return {
    google: Boolean(
      emptyToUndefined(process.env.GOOGLE_CLIENT_ID) &&
        emptyToUndefined(process.env.GOOGLE_CLIENT_SECRET),
    ),
    discord: Boolean(
      emptyToUndefined(process.env.DISCORD_CLIENT_ID) &&
        emptyToUndefined(process.env.DISCORD_CLIENT_SECRET),
    ),
  };
}
