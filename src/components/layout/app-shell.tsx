"use client";

import { MotionConfig } from "motion/react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CommandMenu, SearchOverlay } from "@/components/ui/command-menu";
import { MainContainer } from "./containers";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export interface AppShellProps {
  authConfigured?: boolean;
  children: ReactNode;
}

export function AppShell({ authConfigured = false, children }: AppShellProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const openSearch = useCallback(() => {
    setCommandOpen(false);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeCommand = useCallback(() => setCommandOpen(false), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(false);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-bg-main text-text-primary">
        <a
          href="#main-content"
          className="oa-skip-link rounded-md border border-border-strong bg-surface-card px-4 py-2 text-sm font-medium text-text-primary shadow-floating"
        >
          Skip to main content
        </a>

        <SiteHeader onOpenSearch={openSearch} authConfigured={authConfigured} />
        <MainContainer>{children}</MainContainer>
        <SiteFooter />

        <SearchOverlay open={searchOpen} onClose={closeSearch} />
        <CommandMenu open={commandOpen} onClose={closeCommand} />
      </div>
    </MotionConfig>
  );
}
