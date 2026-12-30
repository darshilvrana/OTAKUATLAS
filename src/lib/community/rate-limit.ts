import "server-only";
import { eq } from "drizzle-orm";
import type { OtakuAtlasDb } from "@/db/client";
import { rateLimits } from "@/db/schema";

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Reuses the Phase 7 PostgreSQL `rate_limits` table so community abuse
 * throttling works across serverless instances without adding Redis.
 */
export async function checkCommunityRateLimit(
  db: OtakuAtlasDb,
  key: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(rateLimits)
      .where(eq(rateLimits.key, key))
      .limit(1);

    if (!existing || now - Number(existing.lastRequest) >= windowMs) {
      await tx
        .insert(rateLimits)
        .values({ key, count: 1, lastRequest: now })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: { count: 1, lastRequest: now },
        });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (existing.count >= maxRequests) {
      const remainingMs = Math.max(0, windowMs - (now - Number(existing.lastRequest)));
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(remainingMs / 1000),
      };
    }

    await tx
      .update(rateLimits)
      .set({ count: existing.count + 1 })
      .where(eq(rateLimits.key, key));

    return { allowed: true, retryAfterSeconds: 0 };
  });
}
