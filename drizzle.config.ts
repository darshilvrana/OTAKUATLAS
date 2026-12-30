import { defineConfig } from "drizzle-kit";

/**
 * Drizzle Kit configuration for OtakuAtlas (General) PostgreSQL.
 *
 * - `drizzle-kit generate` reads schema files only and does NOT require a live database.
 * - `drizzle-kit migrate` requires `DATABASE_URL` to be set via environment variable.
 * - Never hardcode credentials or commit `.env` files.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle/migrations",
  strict: true,
  verbose: true,
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
