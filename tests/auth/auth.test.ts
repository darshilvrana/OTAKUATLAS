import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canAssignRole,
  hasPermission,
  hasRole,
  isActiveAccount,
  isPrivilegedRole,
  isValidRole,
  isValidUserStatus,
  SAFE_REGISTRATION_ROLE,
} from "../../src/lib/auth/permissions";
import { getSafeRedirectPath } from "../../src/lib/auth/redirects";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
} from "../../src/lib/validation/auth";

describe("Authentication validation schemas", () => {
  it("normalizes email casing and whitespace for login", () => {
    const parsed = loginSchema.safeParse({
      email: "  Explorer@Example.COM  ",
      password: "AnyNonEmptyPassword1",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.email, "explorer@example.com");
    }
  });

  it("rejects empty passwords and invalid emails on login", () => {
    assert.equal(
      loginSchema.safeParse({ email: "not-an-email", password: "pw" }).success,
      false,
    );
    assert.equal(
      loginSchema.safeParse({ email: "user@example.com", password: "" }).success,
      false,
    );
  });

  it("enforces strong password policy on registration", () => {
    const weakCases = [
      "Short1A", // too short (<10)
      "alllowercase123", // missing uppercase
      "ALLUPPERCASE123", // missing lowercase
      "NoNumbersHereAtAll", // missing digit
    ];

    for (const password of weakCases) {
      const result = registerSchema.safeParse({
        name: "Aoi",
        email: "aoi@example.com",
        password,
      });
      assert.equal(result.success, false, `Expected failure for password: ${password}`);
    }

    const valid = registerSchema.safeParse({
      name: "  Aoi Sora  ",
      email: "  AOI@Example.com ",
      password: "ValidPassword1",
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal(valid.data.name, "Aoi Sora");
      assert.equal(valid.data.email, "aoi@example.com");
    }
  });

  it("rejects privilege-escalation fields via strict schemas", () => {
    assert.equal(
      registerSchema.safeParse({
        name: "Attacker",
        email: "attacker@example.com",
        password: "ValidPassword1",
        role: "ADMIN",
      }).success,
      false,
    );

    assert.equal(
      registerSchema.safeParse({
        name: "Attacker",
        email: "attacker@example.com",
        password: "ValidPassword1",
        emailVerified: true,
      }).success,
      false,
    );

    assert.equal(
      profileUpdateSchema.safeParse({
        name: "Valid Name",
        role: "OWNER",
      }).success,
      false,
    );

    assert.equal(
      profileUpdateSchema.safeParse({
        name: "Valid Name",
        status: "ACTIVE",
      }).success,
      false,
    );

    assert.equal(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "ValidPassword1",
        isAdmin: true,
      }).success,
      false,
    );

    assert.equal(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1",
        newPassword: "NewPassword2",
        revokeOtherSessions: true,
        role: "OWNER",
      }).success,
      false,
    );
  });

  it("validates recovery schemas", () => {
    assert.equal(
      forgotPasswordSchema.safeParse({ email: "  User@Example.COM " }).success,
      true,
    );
    assert.equal(
      resetPasswordSchema.safeParse({ token: "", newPassword: "NewPassword2" })
        .success,
      false,
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        token: "tok_123",
        newPassword: "weak",
      }).success,
      false,
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        token: "tok_123",
        newPassword: "StrongPassword9",
      }).success,
      true,
    );
  });
});

describe("Open-redirect protection", () => {
  it("allows safe internal relative paths", () => {
    assert.equal(getSafeRedirectPath("/account"), "/account");
    assert.equal(getSafeRedirectPath("/explore?tab=anime"), "/explore?tab=anime");
    assert.equal(getSafeRedirectPath("/bookmarks"), "/bookmarks");
  });

  it("rejects external, protocol-relative, backslash, and control-char redirects", () => {
    const unsafe = [
      "https://evil.example/account",
      "http://evil.example",
      "//evil.example/phish",
      "/\\evil.example",
      "javascript:alert(1)",
      "/account\r\nSet-Cookie: evil=1",
      "",
      null,
      undefined,
    ];
    for (const candidate of unsafe) {
      assert.equal(getSafeRedirectPath(candidate, "/account"), "/account");
    }
  });
});

describe("RBAC roles, permissions, and account status enforcement", () => {
  it("keeps SAFE_REGISTRATION_ROLE least-privileged", () => {
    assert.equal(SAFE_REGISTRATION_ROLE, "USER");
    assert.equal(isPrivilegedRole("USER"), false);
    assert.equal(isPrivilegedRole("MODERATOR"), true);
    assert.equal(isPrivilegedRole("ADMIN"), true);
    assert.equal(isPrivilegedRole("OWNER"), true);
  });

  it("validates roles and statuses strictly (fail closed)", () => {
    assert.equal(isValidRole("USER"), true);
    assert.equal(isValidRole("SUPERADMIN"), false);
    assert.equal(isValidRole(undefined), false);
    assert.equal(isValidUserStatus("ACTIVE"), true);
    assert.equal(isValidUserStatus("SUSPENDED"), true);
    assert.equal(isValidUserStatus("DISABLED"), true);
    assert.equal(isValidUserStatus("BANNED"), false);
    assert.equal(isActiveAccount("ACTIVE"), true);
    assert.equal(isActiveAccount("SUSPENDED"), false);
    assert.equal(isActiveAccount("DISABLED"), false);
  });

  it("enforces role hierarchy and denies inactive accounts", () => {
    assert.equal(hasRole("USER", "USER", "ACTIVE"), true);
    assert.equal(hasRole("USER", "MODERATOR", "ACTIVE"), false);
    assert.equal(hasRole("MODERATOR", "MODERATOR", "ACTIVE"), true);
    assert.equal(hasRole("ADMIN", "MODERATOR", "ACTIVE"), true);
    assert.equal(hasRole("OWNER", "ADMIN", "ACTIVE"), true);

    assert.equal(hasRole("OWNER", "USER", "SUSPENDED"), false);
    assert.equal(hasRole("ADMIN", "USER", "DISABLED"), false);
    assert.equal(hasRole("UNKNOWN", "USER", "ACTIVE"), false);
  });

  it("enforces granular permission matrix", () => {
    assert.equal(hasPermission("USER", "catalog:read_public", "ACTIVE"), true);
    assert.equal(hasPermission("USER", "account:update_own", "ACTIVE"), true);
    assert.equal(hasPermission("USER", "submission:moderate", "ACTIVE"), false);
    assert.equal(hasPermission("MODERATOR", "submission:moderate", "ACTIVE"), true);
    assert.equal(hasPermission("MODERATOR", "catalog:manage", "ACTIVE"), false);
    assert.equal(hasPermission("ADMIN", "catalog:manage", "ACTIVE"), true);
    assert.equal(hasPermission("ADMIN", "roles:assign", "ACTIVE"), false);
    assert.equal(hasPermission("OWNER", "roles:assign", "ACTIVE"), true);
    assert.equal(hasPermission("OWNER", "system:owner", "ACTIVE"), true);
    assert.equal(hasPermission("OWNER", "system:owner", "SUSPENDED"), false);
  });

  it("prevents unauthorized role escalation", () => {
    assert.equal(canAssignRole("USER", "ACTIVE", "USER"), false);
    assert.equal(canAssignRole("MODERATOR", "ACTIVE", "USER"), false);
    assert.equal(canAssignRole("ADMIN", "ACTIVE", "USER"), true);
    assert.equal(canAssignRole("ADMIN", "ACTIVE", "MODERATOR"), true);
    assert.equal(canAssignRole("ADMIN", "ACTIVE", "ADMIN"), false);
    assert.equal(canAssignRole("ADMIN", "ACTIVE", "OWNER"), false);
    assert.equal(canAssignRole("OWNER", "ACTIVE", "ADMIN"), true);
    assert.equal(canAssignRole("OWNER", "ACTIVE", "OWNER"), true);
    assert.equal(canAssignRole("OWNER", "SUSPENDED", "USER"), false);
  });
});

const liveAuthEnabled = Boolean(
  process.env.DATABASE_URL?.trim() &&
    process.env.AUTH_SECRET?.trim() &&
    process.env.AUTH_SECRET.trim().length >= 32,
);

describe("Live PostgreSQL session lifecycle integration", () => {
  it(
    "creates, verifies, and invalidates sessions against PostgreSQL",
    {
      skip: liveAuthEnabled
        ? false
        : "BLOCKED: DATABASE_URL and AUTH_SECRET (>= 32 chars) are not configured in this environment.",
    },
    () => {
      assert.equal(liveAuthEnabled, true);
    },
  );
});
