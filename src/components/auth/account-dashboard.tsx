"use client";

import {
  Bookmark,
  CheckCircle2,
  KeyRound,
  LogOut,
  MailWarning,
  Shield,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import type { UserRole, UserStatus } from "@/lib/auth/permissions";
import {
  changePasswordSchema,
  profileUpdateSchema,
} from "@/lib/validation/auth";
import {
  DestructiveButton,
  OutlineButton,
  PrimaryButton,
} from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Checkbox, TextInput } from "@/components/ui/input";
import { Card, Divider } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";

export interface AccountProfileView {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  status: UserStatus;
  lastLoginAtIso: string | null;
}

export interface AccountDashboardProps {
  user: AccountProfileView;
  emailDeliveryConfigured: boolean;
}

const ROLE_BADGE_VARIANT: Record<UserRole, "neutral" | "cyan" | "violet" | "gold"> = {
  USER: "neutral",
  MODERATOR: "cyan",
  ADMIN: "violet",
  OWNER: "gold",
};

export function AccountDashboard({
  user,
  emailDeliveryConfigured,
}: AccountDashboardProps) {
  const router = useRouter();
  const { push } = useToast();

  const [displayName, setDisplayName] = useState(user.name);
  const [profileError, setProfileError] = useState<string | undefined>();
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [passwordErrors, setPasswordErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
  }>({});
  const [passwordBanner, setPasswordBanner] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [signingOut, setSigningOut] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(undefined);

    const parsed = profileUpdateSchema.safeParse({ name: displayName });
    if (!parsed.success) {
      setProfileError(parsed.error.flatten().fieldErrors.name?.[0]);
      return;
    }

    setSavingProfile(true);
    try {
      const result = await authClient.updateUser({ name: parsed.data.name });
      if (result.error) {
        setProfileError("Unable to update display name. Please try again.");
        return;
      }
      push({
        title: "Profile updated",
        description: "Your display name has been saved.",
        variant: "success",
      });
      router.refresh();
    } catch {
      setProfileError("Unable to reach the server. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordErrors({});
    setPasswordBanner(null);

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      revokeOtherSessions,
    });

    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      setPasswordErrors({
        currentPassword: errors.currentPassword?.[0],
        newPassword: errors.newPassword?.[0],
      });
      return;
    }

    setSavingPassword(true);
    try {
      const result = await authClient.changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: parsed.data.revokeOtherSessions,
      });

      if (result.error) {
        setPasswordBanner(
          "Could not update your password. Confirm your current password and try again.",
        );
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      push({
        title: "Password updated",
        description: revokeOtherSessions
          ? "Your password changed and other sessions were signed out."
          : "Your password has been updated.",
        variant: "success",
      });
    } catch {
      setPasswordBanner("Unable to reach the server. Please try again.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleResendVerification() {
    if (!emailDeliveryConfigured) return;
    setResendingVerification(true);
    try {
      await authClient.sendVerificationEmail({
        email: user.email,
        callbackURL: "/verify-email",
      });
      push({
        title: "Verification requested",
        description: "If a mail adapter is wired, check your inbox shortly.",
        variant: "info",
      });
    } catch {
      push({
        title: "Request failed",
        description: "Unable to request a verification email right now.",
        variant: "error",
      });
    } finally {
      setResendingVerification(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      push({
        title: "Signed out",
        description: "You are now browsing OtakuAtlas as a guest.",
        variant: "info",
      });
      router.push("/");
      router.refresh();
    } catch {
      setSigningOut(false);
      push({
        title: "Sign-out failed",
        description: "Please try signing out again.",
        variant: "error",
      });
    }
  }

  const lastLoginDisplay = user.lastLoginAtIso
    ? new Date(user.lastLoginAtIso).toLocaleString()
    : "Recorded on next sign-in";

  return (
    <div className="space-y-6">
      {/* Overview */}
      <Card className="border-border-strong/70 p-6 shadow-card sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-primary-soft text-brand-primary">
              <User className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1.5">
              <h2 className="truncate font-display text-xl font-semibold text-text-primary">
                {user.name}
              </h2>
              <p className="truncate text-sm text-text-secondary">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge
                  variant={ROLE_BADGE_VARIANT[user.role]}
                  icon={<Shield className="h-3 w-3" />}
                >
                  {user.role}
                </Badge>
                <Badge variant={user.status === "ACTIVE" ? "mint" : "warning"}>
                  {user.status}
                </Badge>
                {user.emailVerified ? (
                  <Badge
                    variant="mint"
                    icon={<CheckCircle2 className="h-3 w-3" />}
                  >
                    Email verified
                  </Badge>
                ) : (
                  <Badge
                    variant="warning"
                    icon={<MailWarning className="h-3 w-3" />}
                  >
                    Email unverified
                  </Badge>
                )}
              </div>
              <p className="pt-1 text-xs text-text-muted">
                Last sign-in: {lastLoginDisplay}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/bookmarks"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-surface-elevated px-4 text-sm font-medium text-text-primary transition hover:border-border-strong md:h-10"
            >
              <Bookmark className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
              Bookmarks
            </Link>
            <DestructiveButton
              onClick={handleSignOut}
              isLoading={signingOut}
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              Sign out
            </DestructiveButton>
          </div>
        </div>

        {!user.emailVerified && (
          <>
            <Divider className="my-5" />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-text-secondary">
                {emailDeliveryConfigured
                  ? "Verify your email address to complete your account profile."
                  : "Email verification delivery is not configured in this environment yet."}
              </p>
              <OutlineButton
                size="sm"
                disabled={!emailDeliveryConfigured}
                isLoading={resendingVerification}
                onClick={handleResendVerification}
              >
                Resend verification
              </OutlineButton>
            </div>
          </>
        )}
      </Card>

      {/* Forms Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <form onSubmit={handleProfileSubmit} className="space-y-4" noValidate>
            <div>
              <h3 className="font-display text-lg font-semibold text-text-primary">
                Profile
              </h3>
              <p className="mt-1 text-xs text-text-secondary">
                Update how your name appears inside OtakuAtlas. Roles and account
                status are managed strictly on the server.
              </p>
            </div>

            <TextInput
              label="Display name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              error={profileError}
              disabled={savingProfile}
            />

            <TextInput
              label="Email address"
              name="email"
              type="email"
              value={user.email}
              disabled
              helperText="Email changes are intentionally locked until mail verification is wired."
            />

            <PrimaryButton type="submit" isLoading={savingProfile}>
              Save profile
            </PrimaryButton>
          </form>
        </Card>

        <Card className="p-6">
          <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
            <div>
              <h3 className="font-display text-lg font-semibold text-text-primary">
                Change password
              </h3>
              <p className="mt-1 text-xs text-text-secondary">
                Use a strong unique password. Leave this blank if your account
                uses OAuth sign-in only.
              </p>
            </div>

            {passwordBanner && (
              <div
                role="alert"
                className="rounded-md border border-status-error/40 bg-status-error-soft px-3.5 py-2.5 text-xs font-medium text-status-error"
              >
                {passwordBanner}
              </div>
            )}

            <TextInput
              label="Current password"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={passwordErrors.currentPassword}
              disabled={savingPassword}
            />

            <TextInput
              label="New password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              helperText="At least 10 characters with uppercase, lowercase, and a number."
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={passwordErrors.newPassword}
              disabled={savingPassword}
            />

            <Checkbox
              label="Sign out other devices"
              description="Revoke other active sessions after changing your password."
              checked={revokeOtherSessions}
              onChange={(e) => setRevokeOtherSessions(e.target.checked)}
              disabled={savingPassword}
            />

            <PrimaryButton
              type="submit"
              isLoading={savingPassword}
              leftIcon={<KeyRound className="h-4 w-4" />}
            >
              Update password
            </PrimaryButton>
          </form>
        </Card>
      </div>
    </div>
  );
}
