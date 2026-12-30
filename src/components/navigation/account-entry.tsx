"use client";

import {
  Bookmark,
  Layers,
  LogIn,
  LogOut,
  PlusCircle,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient, useSession } from "@/lib/auth/client";
import { hasPermission, isValidRole, type UserRole } from "@/lib/auth/permissions";
import { Badge } from "@/components/ui/feedback";
import { Dropdown, DropdownItem } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";

export interface UserMenuProps {
  authConfigured?: boolean;
  displayName?: string;
}

interface MenuUserSnapshot {
  name: string;
  role: UserRole;
}

const ROLE_BADGE_VARIANT: Record<UserRole, "cyan" | "violet" | "gold" | "neutral"> = {
  USER: "neutral",
  MODERATOR: "cyan",
  ADMIN: "violet",
  OWNER: "gold",
};

function UserMenuDropdown({
  fallbackName,
  user,
  onSignOut,
  signingOut,
}: {
  fallbackName: string;
  user: MenuUserSnapshot | null;
  onSignOut?: () => Promise<void>;
  signingOut?: boolean;
}) {
  const triggerLabel = user ? user.name : fallbackName;

  return (
    <Dropdown
      align="right"
      trigger={(props) => (
        <button
          type="button"
          onClick={props.toggle}
          aria-expanded={props["aria-expanded"]}
          aria-haspopup={props["aria-haspopup"]}
          aria-label="Account menu"
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface-card pr-3 pl-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary-soft text-brand-primary">
            <User className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="hidden max-w-[110px] truncate sm:inline">
            {triggerLabel}
          </span>
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-3 py-2">
            <span className="truncate text-xs font-medium text-text-primary">
              {user ? user.name : "Guest"}
            </span>
            {user ? (
              <Badge variant={ROLE_BADGE_VARIANT[user.role]}>{user.role}</Badge>
            ) : (
              <Badge variant="cyan">Optional</Badge>
            )}
          </div>

          <Link
            href="/bookmarks"
            role="menuitem"
            onClick={close}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
          >
            <Bookmark className="h-4 w-4 shrink-0 opacity-85" aria-hidden="true" />
            <span>Bookmarks</span>
          </Link>
          <Link
            href="/collections"
            role="menuitem"
            onClick={close}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
          >
            <Layers className="h-4 w-4 shrink-0 opacity-85" aria-hidden="true" />
            <span>Collections</span>
          </Link>
          <Link
            href="/submit"
            role="menuitem"
            onClick={close}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
          >
            <PlusCircle className="h-4 w-4 shrink-0 opacity-85" aria-hidden="true" />
            <span>Submit Discovery</span>
          </Link>

          <div className="border-t border-border-subtle pt-1">
            {user ? (
              <>
                {hasPermission(user.role, "catalog:manage", "ACTIVE") && (
                  <Link
                    href="/admin"
                    role="menuitem"
                    onClick={close}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-accent-cyan transition-colors hover:bg-surface-elevated"
                  >
                    <ShieldCheck
                      className="h-4 w-4 shrink-0 opacity-90"
                      aria-hidden="true"
                    />
                    <span>Admin Studio</span>
                  </Link>
                )}
                <Link
                  href="/account"
                  role="menuitem"
                  onClick={close}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
                >
                  <Settings
                    className="h-4 w-4 shrink-0 opacity-85"
                    aria-hidden="true"
                  />
                  <span>Account settings</span>
                </Link>
                {onSignOut && (
                  <DropdownItem
                    icon={<LogOut className="h-4 w-4" />}
                    disabled={signingOut}
                    onClick={async () => {
                      await onSignOut();
                      close();
                    }}
                  >
                    {signingOut ? "Signing out..." : "Sign out"}
                  </DropdownItem>
                )}
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  role="menuitem"
                  onClick={close}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
                >
                  <LogIn
                    className="h-4 w-4 shrink-0 opacity-85"
                    aria-hidden="true"
                  />
                  <span>Sign in</span>
                </Link>
                <Link
                  href="/register"
                  role="menuitem"
                  onClick={close}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
                >
                  <UserPlus
                    className="h-4 w-4 shrink-0 opacity-85"
                    aria-hidden="true"
                  />
                  <span>Create account</span>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </Dropdown>
  );
}

function LiveUserMenu({ displayName }: { displayName: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const { push } = useToast();
  const [signingOut, setSigningOut] = useState(false);

  const rawUser = session?.user as Record<string, unknown> | undefined;
  const user: MenuUserSnapshot | null = session?.user
    ? {
        name: session.user.name,
        role: isValidRole(rawUser?.role) ? rawUser.role : "USER",
      }
    : null;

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
      push({
        title: "Sign-out failed",
        description: "Please try signing out again.",
        variant: "error",
      });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <UserMenuDropdown
      fallbackName={displayName}
      user={user}
      onSignOut={handleSignOut}
      signingOut={signingOut}
    />
  );
}

/**
 * Renders the account dropdown cleanly with optional authentication.
 * When `authConfigured` is false, skips `useSession()` to avoid 503 polling noise.
 */
export function UserMenu({
  authConfigured = false,
  displayName = "Account",
}: UserMenuProps) {
  if (!authConfigured) {
    return <UserMenuDropdown fallbackName={displayName} user={null} />;
  }
  return <LiveUserMenu displayName={displayName} />;
}

export function AccountEntry({
  authConfigured = false,
}: {
  authConfigured?: boolean;
}) {
  return (
    <div className="hidden sm:inline-flex">
      <UserMenu authConfigured={authConfigured} displayName="Account" />
    </div>
  );
}
