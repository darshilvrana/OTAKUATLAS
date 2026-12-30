import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateAdminAccess } from "../../src/lib/auth/admin-policy";
import {
  validateImageUploadMeta,
  validateSafeImageUrl,
} from "../../src/lib/storage/media-storage";
import {
  adminCatalogCreateSchema,
  adminCatalogDeleteSchema,
  adminEditorialUpsertSchema,
  sanitizeAuditMetadata,
  sanitizeAuditSummary,
  toSlug,
  wouldCreateCategoryCycle,
} from "../../src/lib/validation/admin";

describe("Admin RBAC access policy", () => {
  it("fails closed when auth is unconfigured or user is guest", () => {
    assert.equal(evaluateAdminAccess(false, null).state, "unconfigured");
    assert.equal(evaluateAdminAccess(true, null).state, "unauthenticated");
  });

  it("denies USER, MODERATOR, and suspended ADMIN/OWNER accounts", () => {
    const cases = [
      { id: "1", name: "User", email: "u@example.com", role: "USER" as const, status: "ACTIVE" as const },
      { id: "2", name: "Mod", email: "m@example.com", role: "MODERATOR" as const, status: "ACTIVE" as const },
      { id: "3", name: "Admin", email: "a@example.com", role: "ADMIN" as const, status: "SUSPENDED" as const },
      { id: "4", name: "Owner", email: "o@example.com", role: "OWNER" as const, status: "DISABLED" as const },
    ];
    for (const actor of cases) {
      assert.equal(evaluateAdminAccess(true, actor, "catalog:manage").state, "forbidden");
      assert.equal(evaluateAdminAccess(true, actor, "audit:read").state, "forbidden");
    }
  });

  it("authorizes active ADMIN and OWNER accounts", () => {
    const admin = { id: "a", name: "Admin", email: "a@example.com", role: "ADMIN" as const, status: "ACTIVE" as const };
    const owner = { id: "o", name: "Owner", email: "o@example.com", role: "OWNER" as const, status: "ACTIVE" as const };

    assert.equal(evaluateAdminAccess(true, admin, "catalog:manage").state, "authorized");
    assert.equal(evaluateAdminAccess(true, admin, "audit:read").state, "authorized");
    assert.equal(evaluateAdminAccess(true, owner, "catalog:manage").state, "authorized");
    assert.equal(evaluateAdminAccess(true, owner, "audit:read").state, "authorized");
  });
});

describe("Admin catalog validation & mass-assignment protection", () => {
  const validPayload = {
    title: "Atlas Anime Guide",
    slug: "atlas-anime-guide",
    shortDescription: "Official discovery guide for seasonal anime platforms.",
    description: "Detailed plain-text editorial description of this platform.",
    contentType: "ANIME",
    subcategory: "Discovery Tool",
    primaryExternalUrl: "https://example.org",
    coverImageUrl: "/images/hero-atlas.jpg",
  };

  it("accepts valid catalog payloads and generates clean slugs", () => {
    assert.equal(adminCatalogCreateSchema.safeParse(validPayload).success, true);
    assert.equal(toSlug("  My Hero Atlas: Season 2!  "), "my-hero-atlas-season-2");
  });

  it("rejects mass-assignment fields and unsafe URLs", () => {
    assert.equal(
      adminCatalogCreateSchema.safeParse({ ...validPayload, createdBy: "spoof" }).success,
      false,
    );
    assert.equal(
      adminCatalogCreateSchema.safeParse({
        ...validPayload,
        primaryExternalUrl: "javascript:alert(1)",
      }).success,
      false,
    );
    assert.equal(
      adminCatalogCreateSchema.safeParse({
        ...validPayload,
        coverImageUrl: "data:image/svg+xml,<svg/>",
      }).success,
      false,
    );
  });

  it("requires UUID + confirmSlug for deletion safeguard", () => {
    assert.equal(
      adminCatalogDeleteSchema.safeParse({
        id: "550e8400-e29b-41d4-a716-446655440000",
        confirmSlug: "atlas-anime-guide",
      }).success,
      true,
    );
    assert.equal(
      adminCatalogDeleteSchema.safeParse({
        id: "550e8400-e29b-41d4-a716-446655440000",
        confirmSlug: "",
      }).success,
      false,
    );
  });

  it("enforces single target XOR and editorial flag on placements", () => {
    const idA = "550e8400-e29b-41d4-a716-446655440000";
    const idB = "660e8400-e29b-41d4-a716-446655440000";
    assert.equal(
      adminEditorialUpsertSchema.safeParse({
        sectionKey: "FEATURED_DISCOVERIES",
        catalogItemId: idA,
        collectionId: idB,
      }).success,
      false,
    );
    assert.equal(
      adminEditorialUpsertSchema.safeParse({
        sectionKey: "TRENDING_EDITORIAL",
        catalogItemId: idA,
        isEditorialCuration: false,
      }).success,
      false,
    );
    assert.equal(
      adminEditorialUpsertSchema.safeParse({
        sectionKey: "TRENDING_EDITORIAL",
        catalogItemId: idA,
        isEditorialCuration: true,
      }).success,
      true,
    );
  });
});

describe("Category hierarchy cycle prevention", () => {
  const parents = new Map<string, string | null>([
    ["a", null],
    ["b", "a"],
    ["c", "b"],
  ]);

  it("blocks self-parenting, multi-hop cycles, and missing parents", () => {
    assert.equal(wouldCreateCategoryCycle("a", "a", parents), true);
    assert.equal(wouldCreateCategoryCycle("a", "c", parents), true);
    assert.equal(wouldCreateCategoryCycle("b", "c", parents), true);
    assert.equal(wouldCreateCategoryCycle("a", "missing", parents), true);
  });

  it("allows valid non-cyclic parent links", () => {
    assert.equal(wouldCreateCategoryCycle("c", "a", parents), false);
    assert.equal(wouldCreateCategoryCycle("c", null, parents), false);
    assert.equal(wouldCreateCategoryCycle(undefined, "b", parents), false);
  });
});

describe("Media URL & upload validation", () => {
  it("accepts safe local /images/ paths and https URLs", () => {
    assert.equal(validateSafeImageUrl("/images/hero-atlas.jpg").ok, true);
    assert.equal(validateSafeImageUrl("https://cdn.example.org/cover.webp").ok, true);
    assert.equal(validateSafeImageUrl("").ok, true);
  });

  it("rejects traversal, protocol-relative, data, and javascript URLs", () => {
    assert.equal(validateSafeImageUrl("/images/../secret.png").ok, false);
    assert.equal(validateSafeImageUrl("//evil.example/img.png").ok, false);
    assert.equal(validateSafeImageUrl("javascript:alert(1)").ok, false);
    assert.equal(validateSafeImageUrl("data:image/png;base64,abc").ok, false);
  });

  it("allows safe raster upload MIME types and blocks SVG / oversized files", () => {
    assert.equal(
      validateImageUploadMeta({ filename: "cover.webp", mimeType: "image/webp", sizeBytes: 500_000 }).ok,
      true,
    );
    assert.equal(
      validateImageUploadMeta({ filename: "icon.svg", mimeType: "image/svg+xml", sizeBytes: 2_000 }).ok,
      false,
    );
    assert.equal(
      validateImageUploadMeta({ filename: "huge.png", mimeType: "image/png", sizeBytes: 6 * 1024 * 1024 }).ok,
      false,
    );
  });
});

describe("Audit log secret sanitization", () => {
  it("strips credential keys and redacts Postgres URIs", () => {
    const clean = sanitizeAuditMetadata({
      slug: "demo-item",
      password: "SuperSecretPassword1",
      sessionToken: "raw-token-value",
      apiKey: "sk_live_123",
      note: "failed connecting to postgresql://user:pass@host/db",
    });

    assert.equal(clean.slug, "demo-item");
    assert.equal("password" in clean, false);
    assert.equal("sessionToken" in clean, false);
    assert.equal("apiKey" in clean, false);
    assert.equal(
      clean.note,
      "failed connecting to postgresql://[REDACTED]",
    );

    const summary = sanitizeAuditSummary(
      "Updated entry with password=abc123 and postgresql://u:p@h/db",
    );
    assert.equal(summary.includes("abc123"), false);
    assert.equal(summary.includes("u:p@h"), false);
  });
});
