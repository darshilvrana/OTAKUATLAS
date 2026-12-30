"use client";

import {
  Bell,
  BookOpen,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldAlert,
  Sparkles,
  Tags,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth/client";
import { useBodyScrollLock, useDismiss, useFocusTrap } from "@/hooks/use-dismiss";
import { VARIANTS } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ThemeToggle } from "@/components/navigation/theme-toggle";
import { IconButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Dropdown, DropdownItem, Popover } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";

export interface AdminNavEntry {
  label: string;
  href: string;
  icon:
    | "dashboard"
    | "catalog"
    | "taxonomy"
    | "collections"
    | "editorial"
    | "moderation"
    | "media"
    | "audit";
  requiresCatalogManage?: boolean;
}

const ADMIN_NAV: readonly AdminNavEntry[] = [
  { label: "Overview", href: "/admin", icon: "dashboard", requiresCatalogManage: true },
  { label: "Catalog", href: "/admin/catalog", icon: "catalog", requiresCatalogManage: true },
  { label: "Taxonomy", href: "/admin/taxonomy", icon: "taxonomy", requiresCatalogManage: true },
  { label: "Collections", href: "/admin/collections", icon: "collections", requiresCatalogManage: true },
  { label: "Editorial", href: "/admin/editorial", icon: "editorial", requiresCatalogManage: true },
  { label: "Moderation", href: "/admin/moderation", icon: "moderation" },
  { label: "Media", href: "/admin/media", icon: "media", requiresCatalogManage: true },
  { label: "Audit Log", href: "/admin/audit", icon: "audit", requiresCatalogManage: true },
];

function NavIcon({ name, className }: { name: AdminNavEntry["icon"]; className?: string }) {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case "catalog":
      return <BookOpen className={className} aria-hidden="true" />;
    case "taxonomy":
      return <Tags className={className} aria-hidden="true" />;
    case "collections":
      return <Layers className={className} aria-hidden="true" />;
    case "editorial":
      return <Sparkles className={className} aria-hidden="true" />;
    case "moderation":
      return <ShieldAlert className={className} aria-hidden="true" />;
    case "media":
      return <ImageIcon className={className} aria-hidden="true" />;
    case "audit":
      return <ScrollText className={className} aria-hidden="true" />;
  }
}

export interface AdminShellProps {
  actor: {
    name: string;
    email: string;
    role: string;
  };
  canManageCatalog?: boolean;
  recentNotificationCount?: number;
  recentNotifications?: Array<{
    id: string;
    summary: string;
    action: string;
    createdAtIso: string;
  }>;
  children: ReactNode;
}

function buildBreadcrumbs(pathname: string): Array<{ label: string; href: string }> {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs: Array<{ label: string; href: string }> = [];
  let acc = "";
  for (const seg of segments) {
    acc += `/${seg}`;
    const label =
      seg === "admin"
        ? "Admin"
        : seg === "new"
          ? "Create"
          : seg.length > 24
            ? "Edit Entry"
            : seg.charAt(0).toUpperCase() + seg.slice(1);
    crumbs.push({ label, href: acc });
  }
  return crumbs;
}

export function AdminShell({
  actor,
  canManageCatalog = true,
  recentNotificationCount = 0,
  recentNotifications = [],
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { push } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  useBodyScrollLock(drawerOpen);
  useDismiss(drawerRef, drawerOpen, closeDrawer);
  useFocusTrap(drawerRef, drawerOpen, { initialFocusRef: closeRef });

  const breadcrumbs = buildBreadcrumbs(pathname);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      push({ title: "Signed out", variant: "info" });
      router.push("/");
      router.refresh();
    } catch {
      setSigningOut(false);
      push({ title: "Sign-out failed", variant: "error" });
    }
  }

  const sidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border-subtle px-5">
        <div className="flex items-center gap-2.5">
          <BrandLogo href="/admin" />
          <Badge variant="violet" className="hidden sm:inline-flex">
            Studio
          </Badge>
        </div>
        {onNavigate && (
          <IconButton
            ref={closeRef}
            label="Close admin menu"
            icon={<X className="h-5 w-5" />}
            variant="ghost"
            onClick={onNavigate}
          />
        )}
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ADMIN_NAV.filter((item) => !item.requiresCatalogManage || canManageCatalog).map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-brand-primary-soft text-text-primary shadow-subtle"
                  : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
              )}
            >
              <NavIcon
                name={item.icon}
                className={cn("h-4 w-4 shrink-0", isActive ? "text-accent-cyan" : "opacity-80")}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border-subtle p-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center justify-between rounded-lg border border-border bg-surface-card px-3.5 text-xs font-medium text-text-secondary transition hover:border-border-strong hover:text-text-primary"
        >
          <span>View General Site</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-bg-main text-text-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border-subtle bg-bg-secondary lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        {sidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[var(--oa-z-modal)] flex justify-end lg:hidden" role="presentation">
            <motion.div
              variants={VARIANTS.fadeIn}
              initial="hidden"
              animate="visible"
              exit="exit"
              aria-hidden="true"
              className="absolute inset-0 bg-[var(--oa-surface-overlay)] backdrop-blur-sm"
            />
            <motion.div
              ref={drawerRef}
              variants={VARIANTS.drawerRight}
              initial="hidden"
              animate="visible"
              exit="exit"
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation drawer"
              className="relative z-10 h-full w-full max-w-xs border-l border-border-strong bg-bg-secondary shadow-modal"
            >
              {sidebarContent(closeDrawer)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="oa-glass sticky top-0 z-[var(--oa-z-header)] flex h-16 items-center justify-between gap-3 border-b border-border-subtle px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg:hidden">
              <IconButton
                label="Open admin menu"
                icon={<Menu className="h-5 w-5" />}
                onClick={() => setDrawerOpen(true)}
              />
            </div>

            <nav aria-label="Breadcrumbs" className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <span key={crumb.href} className="flex min-w-0 items-center gap-1.5">
                    {idx > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                    )}
                    {isLast ? (
                      <span className="truncate font-semibold text-text-primary">
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        href={crumb.href}
                        className="truncate text-text-secondary transition hover:text-accent-cyan"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Notifications foundation popover backed by real recent audit activity */}
            <Popover
              align="right"
              trigger={(props) => (
                <button
                  type="button"
                  onClick={props.toggle}
                  aria-expanded={props["aria-expanded"]}
                  aria-label="Recent admin notifications"
                  className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-text-secondary transition hover:bg-surface-elevated hover:text-text-primary"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {recentNotificationCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent-cyan"
                    />
                  )}
                </button>
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                  <span className="text-xs font-semibold text-text-primary">
                    Recent Activity
                  </span>
                  <Link
                    href="/admin/audit"
                    className="text-[11px] font-medium text-accent-cyan hover:underline"
                  >
                    Audit log
                  </Link>
                </div>
                {recentNotifications.length === 0 ? (
                  <p className="text-xs text-text-muted">
                    No recorded admin actions yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {recentNotifications.slice(0, 5).map((note) => (
                      <li key={note.id} className="space-y-0.5 text-xs">
                        <p className="line-clamp-2 text-text-primary">{note.summary}</p>
                        <p className="font-mono text-[10px] text-text-muted">
                          {note.action} · {new Date(note.createdAtIso).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Popover>

            <ThemeToggle />

            <Dropdown
              align="right"
              trigger={(props) => (
                <button
                  type="button"
                  onClick={props.toggle}
                  aria-expanded={props["aria-expanded"]}
                  aria-haspopup={props["aria-haspopup"]}
                  aria-label="Admin account menu"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface-card pr-3 pl-1.5 text-xs font-medium text-text-secondary transition hover:border-border-strong hover:text-text-primary"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary-soft text-brand-primary">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {actor.name}
                  </span>
                </button>
              )}
            >
              {(close) => (
                <div className="space-y-1">
                  <div className="border-b border-border-subtle px-3 py-2">
                    <p className="truncate text-xs font-semibold text-text-primary">
                      {actor.name}
                    </p>
                    <p className="truncate text-[11px] text-text-muted">{actor.email}</p>
                    <div className="mt-1.5">
                      <Badge variant={actor.role === "OWNER" ? "gold" : "violet"}>
                        {actor.role}
                      </Badge>
                    </div>
                  </div>
                  <Link
                    href="/account"
                    role="menuitem"
                    onClick={close}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    <span>Account settings</span>
                  </Link>
                  <DropdownItem
                    icon={<LogOut className="h-4 w-4" />}
                    disabled={signingOut}
                    onClick={async () => {
                      await handleSignOut();
                      close();
                    }}
                  >
                    {signingOut ? "Signing out..." : "Sign out"}
                  </DropdownItem>
                </div>
              )}
            </Dropdown>
          </div>
        </header>

        <main id="admin-main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
