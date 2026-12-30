import { z } from "zod";

const ALLOWED_PROTOCOLS = new Set(["https:", "http:"]);

const externalUrlSchema = z.string().trim().min(1).max(2048);

/**
 * Validates that a user- or catalog-supplied external URL uses http(s),
 * contains no embedded credentials, and parses cleanly via the WHATWG URL API.
 *
 * Note: This does NOT protect against SSRF by itself. Any future server-side
 * availability checker must additionally enforce DNS/IP allow-denylists,
 * redirect limits, timeouts, and egress controls.
 */
export function parseSafeExternalUrl(raw: string): URL | null {
  const checked = externalUrlSchema.safeParse(raw);
  if (!checked.success) return null;

  let parsed: URL;
  try {
    parsed = new URL(checked.data);
  } catch {
    return null;
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return null;
  if (parsed.username || parsed.password) return null;

  return parsed;
}

/**
 * Returns a normalized href string if the URL is safe for external linking,
 * or null otherwise.
 */
export function getSafeExternalHref(raw: string): string | null {
  return parseSafeExternalUrl(raw)?.toString() ?? null;
}
