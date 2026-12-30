import Link from "next/link";
import { useId } from "react";
import { SITE_CONFIG } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  href?: string;
  className?: string;
}

export function BrandLogo({
  compact = false,
  showTagline = false,
  href = "/",
  className,
}: BrandLogoProps) {
  const gradientId = useId();

  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-offset-4 sm:gap-2.5",
        className,
      )}
      aria-label={`${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`}
    >
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-strong/70 bg-surface-card shadow-subtle transition-all duration-200 group-hover:border-accent-cyan/60 group-hover:shadow-glow-indigo sm:h-9 sm:w-9">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={gradientId}
              x1="2"
              y1="2"
              x2="22"
              y2="22"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--oa-brand-primary)" />
              <stop offset="55%" stopColor="var(--oa-brand-secondary)" />
              <stop offset="100%" stopColor="var(--oa-accent-cyan)" />
            </linearGradient>
          </defs>
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke={`url(#${gradientId})`}
            strokeWidth="1.75"
            strokeOpacity="0.85"
          />
          <path
            d="M12 4.5L14.2 9.8L19.5 12L14.2 14.2L12 19.5L9.8 14.2L4.5 12L9.8 9.8L12 4.5Z"
            fill={`url(#${gradientId})`}
          />
          <circle cx="12" cy="12" r="2" fill="var(--oa-bg-main)" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[15px] font-bold tracking-tight text-text-primary sm:text-[17px]">
            Otaku<span className="oa-text-gradient-brand">Atlas</span>
          </span>
          {showTagline && (
            <span className="mt-0.5 text-[11px] font-normal tracking-wide text-text-muted">
              {SITE_CONFIG.tagline}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
