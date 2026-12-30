"use client";

import { BrandLogo } from "./brand-logo";
import { PageContainer } from "./containers";
import { AccountEntry } from "@/components/navigation/account-entry";
import { DesktopNavigation } from "@/components/navigation/desktop-navigation";
import { MobileNavigation } from "@/components/navigation/mobile-navigation";
import { SearchTrigger } from "@/components/navigation/search-trigger";
import { ThemeToggle } from "@/components/navigation/theme-toggle";

export interface SiteHeaderProps {
  onOpenSearch: () => void;
  authConfigured?: boolean;
}

export function SiteHeader({
  onOpenSearch,
  authConfigured = false,
}: SiteHeaderProps) {
  return (
    <header className="oa-glass sticky top-0 z-[var(--oa-z-header)] border-b border-border-subtle pt-[var(--oa-safe-top)]">
      <PageContainer className="flex h-[var(--oa-header-height)] items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-4 xl:gap-6">
          <BrandLogo />
          <DesktopNavigation />
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <SearchTrigger onClick={onOpenSearch} />
          <ThemeToggle />
          <AccountEntry authConfigured={authConfigured} />
          <MobileNavigation
            onOpenSearch={onOpenSearch}
            authConfigured={authConfigured}
          />
        </div>
      </PageContainer>
    </header>
  );
}
