import { z } from "zod";
import { contentTypeSchema } from "@/db/validation";

export const userPreferencesInputSchema = z
  .object({
    personalizationEnabled: z.boolean().default(true),
    preferredContentTypes: z.array(contentTypeSchema).max(4).default([]),
    preferredCategoryIds: z.array(z.string().uuid()).max(30).default([]),
    preferredGenreIds: z.array(z.string().uuid()).max(30).default([]),
    preferredTagIds: z.array(z.string().uuid()).max(40).default([]),
    preferredPlatformIds: z.array(z.string().uuid()).max(16).default([]),
  })
  .strict();

export const bookmarkToggleSchema = z
  .object({
    catalogItemId: z.string().uuid(),
  })
  .strict();

export const recommendationQuerySchema = z.object({
  mode: z.enum(["home", "similar", "explore_different"]).default("home"),
  itemId: z.string().uuid().optional(),
  crossMedium: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  limit: z.coerce.number().int().min(1).max(24).default(6),
});

export type UserPreferencesInput = z.infer<typeof userPreferencesInputSchema>;
