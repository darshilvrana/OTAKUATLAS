import { z } from "zod";
import { parseSafeExternalUrl } from "@/lib/security/url";

export const SUBMISSION_CATEGORIES = [
  "Anime Streaming Platforms",
  "Anime Discovery Tools",
  "Manga Platforms",
  "Manhwa Platforms",
  "Manhua Platforms",
  "Web Novel Platforms",
  "Light Novel Platforms",
  "Digital Books",
  "PC Games",
  "Mobile Games",
  "Browser Games",
  "Anime RPGs",
  "Gacha Games",
  "MMORPGs",
  "Visual Novels",
  "Indie Games",
  "Anime Communities",
  "Manga Communities",
  "Gaming Communities",
  "Art & Illustration",
  "Entertainment Trackers",
  "Discovery Tools",
] as const;

export const SUBMISSION_PLATFORM_TYPES = [
  "Website",
  "Mobile App (Android / iOS)",
  "Desktop Application / Launcher",
  "Browser Game",
  "Community Forum / Wiki",
  "Tracking / Utility Tool",
  "Other Official Destination",
] as const;

export const submissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the official website or platform name (at least 2 characters).")
    .max(120, "Keep the platform name under 120 characters."),
  officialUrl: z
    .string()
    .trim()
    .min(1, "Enter the official website URL.")
    .max(2048, "URL is too long.")
    .refine(
      (value) => {
        const parsed = parseSafeExternalUrl(value);
        return parsed !== null && parsed.protocol === "https:";
      },
      {
        message:
          "Enter a valid official https:// URL with no embedded credentials.",
      },
    ),
  category: z.enum(SUBMISSION_CATEGORIES, {
    message: "Select a General (SFW) category.",
  }),
  platformType: z.enum(SUBMISSION_PLATFORM_TYPES, {
    message: "Select the destination platform type.",
  }),
  description: z
    .string()
    .trim()
    .min(20, "Add a concise description (at least 20 characters).")
    .max(600, "Keep the description under 600 characters."),
  additionalInfo: z
    .string()
    .trim()
    .max(400, "Keep additional information under 400 characters.")
    .optional(),
});

export type SubmissionFormValues = z.infer<typeof submissionSchema>;
