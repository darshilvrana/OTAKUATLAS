"use client";

import { ChevronRight, LogIn, Menu, Search, User, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useSession } from "@/lib/auth/client";
import { PRIMARY_NAV_ITEMS } from "@/lib/config/navigation";
import { useBodyScrollLock, useDismiss, useFocusTrap } from "@/hooks/use-dismiss";
import { VARIANTS } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";
import { BrandLogo } from "@/components/layout/brand-logo";
import { IconButton } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";

export interface MobileNavigationProps {
  onOpenSearch: () => void;
  authConfigured?: boolean;
}

function LiveMobileAccountLink({ onClose }: { onClose: () => void }) {
  const { data: session } = useSession();
  if (session?.user) {
    return (
      <Link
        href="/account"
        onClick={onClose}
        className="flex h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-medium text-text-on-brand shadow-subtle transition hover:bg-brand-primary-hover"
      >
        <User className="h-4 w-4" aria-hidden="true" />
        <span className="truncate">{session.user.name}</span>
      </Link>
    );
  }
  return <GuestMobileAccountLink onClose={onClose} />;
}

function GuestMobileAccountLink({ onClose }: { onClose: () => void }) {
  return (
    <Link
      href="/login"
      onClick={onClose}
      className="flex h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-medium text-text-on-brand shadow-subtle transition hover:bg-brand-primary-hover"
    >
      <LogIn className="h-4 w-4" aria-hidden="true" />
      <span>Sign in (Optional)</span>
    </Link>
  );
}

export function MobileNavigation({
  onOpenSearch,
  authConfigured = false,
}: MobileNavigationProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useBodyScrollLock(open);
  useDismiss(drawerRef, open, close);
  useFocusTrap(drawerRef, open, { initialFocusRef: closeButtonRef });

  return (
    <div className="lg:hidden">
      <IconButton
        label="Open navigation menu"
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        icon={<Menu className="h-5 w-5" />}
        variant="ghost"
        onClick={() => setOpen(true)}
      />

      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-[var(--oa-z-modal)] flex justify-end"
            role="presentation"
          >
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
              id="mobile-nav-drawer"
              variants={VARIANTS.drawerRight}
              initial="hidden"
              animate="visible"
              exit="exit"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              className="relative z-10 flex h-full w-full max-w-xs flex-col border-l border-border-strong bg-bg-secondary pt-[var(--oa-safe-top)] pb-[var(--oa-safe-bottom)] shadow-modal"
            >
              <div className="flex h-16 items-center justify-between border-b border-border-subtle px-5">
                <BrandLogo />
                <IconButton
                  ref={closeButtonRef}
                  label="Close navigation menu"
                  icon={<X className="h-5 w-5" />}
                  variant="ghost"
                  onClick={close}
                />
              </div>

              <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-5">
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onOpenSearch();
                  }}
                  className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface-card px-3.5 text-left text-sm text-text-muted transition hover:border-accent-cyan/60 hover:text-text-primary active:scale-[0.99]"
                >
                  <Search className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                  <span>Search OtakuAtlas...</span>
                </button>

                <nav aria-label="Mobile primary" className="flex flex-col gap-1">
                  {PRIMARY_NAV_ITEMS.map((item) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={close}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex min-h-[48px] items-center justify-between rounded-lg px-3.5 py-2.5 transition-colors active:scale-[0.99]",
                          isActive
                            ? "bg-brand-primary-soft text-text-primary"
                            : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            {item.label}
                          </span>
                          <span className="block truncate text-xs text-text-muted">
                            {item.description}
                          </span>
                        </span>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-text-muted"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </nav>

                <div className="mt-auto space-y-4 border-t border-border-subtle pt-4">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-medium text-text-secondary">
                      Appearance
                    </span>
                    <ThemeToggle compact={false} />
                  </div>
                  {authConfigured ? (
                    <LiveMobileAccountLink onClose={close} />
                  ) : (
                    <GuestMobileAccountLink onClose={close} />
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
