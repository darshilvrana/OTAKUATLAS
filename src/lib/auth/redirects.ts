/**
 * Ensures post-auth redirect targets stay strictly on same-origin relative paths.
 * Rejects protocol-relative (`//`), backslash-escaped (`/\`), absolute URLs,
 * and control characters to prevent open-redirect vulnerabilities.
 */
export function getSafeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/account",
): string {
  if (typeof candidate !== "string") return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  return trimmed;
}
