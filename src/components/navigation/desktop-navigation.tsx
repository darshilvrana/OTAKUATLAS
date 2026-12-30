"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRIMARY_NAV_ITEMS } from "@/lib/config/navigation";
import { MOTION_SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";

export function DesktopNavigation({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className={cn("hidden items-center gap-0.5 lg:flex", className)}
    >
      {PRIMARY_NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative inline-flex h-9 items-center rounded-md px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 xl:px-3 xl:text-sm",
              isActive
                ? "text-text-primary"
                : "text-text-secondary hover:bg-surface-elevated/70 hover:text-text-primary",
            )}
          >
            {item.label}
            {isActive && (
              <motion.span
                layoutId="oa-desktop-nav-indicator"
                transition={MOTION_SPRING.snappy}
                aria-hidden="true"
                className="oa-gradient-brand absolute right-2.5 bottom-1 left-2.5 h-0.5 rounded-full xl:right-3 xl:left-3"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
