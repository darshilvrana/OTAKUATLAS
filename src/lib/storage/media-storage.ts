import { parseSafeExternalUrl } from "@/lib/security/url";

export const ALLOWED_UPLOAD_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export type AllowedUploadImageMimeType =
  (typeof ALLOWED_UPLOAD_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB

const SAFE_LOCAL_IMAGE_PATH = /^\/images\/[a-zA-Z0-9][a-zA-Z0-9/_-]*\.(?:png|jpg|jpeg|webp|avif|svg)$/i;

/**
 * Validates an artwork URL saved in the catalog or collections.
 * Accepts either:
 *  - a safe site-relative `/images/...` path (no traversal, no protocol-relative `//`)
 *  - a valid `http(s)` URL with no embedded credentials
 * Rejects `javascript:`, `data:`, `blob:`, `file:`, and malformed values.
 */
export function validateSafeImageUrl(
  raw: string | null | undefined,
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === null || raw === undefined) return { ok: true, value: null };
  const trimmed = raw.trim();
  if (trimmed === "") return { ok: true, value: null };
  if (trimmed.length > 512) {
    return { ok: false, error: "Image URL must be 512 characters or fewer." };
  }

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("..") || trimmed.includes("\\")) {
      return { ok: false, error: "Local image paths must stay under /images/ without traversal." };
    }
    if (!SAFE_LOCAL_IMAGE_PATH.test(trimmed)) {
      return {
        ok: false,
        error: "Local image paths must point to an image file under /images/.",
      };
    }
    return { ok: true, value: trimmed };
  }

  const parsed = parseSafeExternalUrl(trimmed);
  if (!parsed) {
    return {
      ok: false,
      error: "Image URL must be a valid https:// (or /images/...) address without credentials.",
    };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "Only http(s) image URLs are allowed." };
  }
  return { ok: true, value: parsed.toString() };
}

export interface ImageUploadMetadata {
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export function validateImageUploadMeta(
  meta: ImageUploadMetadata,
): { ok: true; sanitizedFilename: string } | { ok: false; error: string } {
  if (
    !ALLOWED_UPLOAD_IMAGE_MIME_TYPES.includes(
      meta.mimeType as AllowedUploadImageMimeType,
    )
  ) {
    return {
      ok: false,
      error:
        "Unsupported image type. Allowed types for uploads: JPEG, PNG, WebP, and AVIF. SVG uploads are blocked.",
    };
  }

  if (!Number.isFinite(meta.sizeBytes) || meta.sizeBytes <= 0) {
    return { ok: false, error: "Uploaded file appears to be empty." };
  }
  if (meta.sizeBytes > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      ok: false,
      error: "Image exceeds the 5 MiB maximum upload size.",
    };
  }

  const base = meta.filename
    .split(/[\\/]/)
    .pop()
    ?.toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);

  if (!base) {
    return { ok: false, error: "Invalid image filename." };
  }

  return { ok: true, sanitizedFilename: base };
}

export interface MediaUploadResult {
  url: string;
  storageKey: string;
  contentType: AllowedUploadImageMimeType;
  sizeBytes: number;
}

export interface MediaStorageProvider {
  readonly name: string;
  readonly configured: boolean;
  upload(
    buffer: Uint8Array,
    meta: ImageUploadMetadata,
  ): Promise<MediaUploadResult>;
}

/**
 * Default safe stub preventing writes to ephemeral serverless filesystems.
 * Replace with an S3 / Cloudflare R2 / GCS adapter once credentials exist.
 */
export function getMediaStorageProvider(): MediaStorageProvider {
  return {
    name: "unconfigured",
    configured: false,
    async upload() {
      throw new Error(
        "Object storage is not configured. Configure an S3-compatible provider before enabling binary uploads.",
      );
    },
  };
}

export function isMediaStorageConfigured(): boolean {
  return getMediaStorageProvider().configured;
}
