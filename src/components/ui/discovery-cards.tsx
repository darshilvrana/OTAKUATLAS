import { ArrowUpRight, Bookmark, Compass, Layers, Sparkles, Star } from "lucide-react";
import type { ReactNode } from "react";
import { getSafeExternalHref } from "@/lib/security/url";
import { cn } from "@/lib/utils/cn";
import { Badge, StatusBadge, type StatusKind } from "./feedback";

export interface DiscoveryCardProps {
  title: string;
  category: string;
  summary: string;
  status?: StatusKind;
  rating?: number;
  tags?: readonly string[];
  href?: string;
  accent?: ReactNode;
  className?: string;
}

export function DiscoveryCard({
  title,
  category,
  summary,
  status = "verified",
  rating,
  tags = [],
  href,
  accent,
  className,
}: DiscoveryCardProps) {
  const safeHref = href ? getSafeExternalHref(href) : null;

  return (
    <article
      className={cn(
        "group flex h-full flex-col rounded-lg border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 ease-[var(--oa-ease-standard)] hover:-translate-y-0.5 hover:border-brand-primary/60 hover:shadow-glow-indigo",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-accent-cyan"
            aria-hidden="true"
          >
            {accent ?? <Compass className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[11px] tracking-[0.12em] text-text-muted uppercase">
              {category}
            </p>
            <h3 className="truncate text-base font-semibold text-text-primary">
              {title}
            </h3>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>

      <p className="mt-3.5 line-clamp-2 flex-1 text-sm leading-relaxed text-text-secondary">
        {summary}
      </p>

      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="neutral">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3.5">
        {typeof rating === "number" ? (
          <span className="oa-tabular inline-flex items-center gap-1 text-xs font-medium text-accent-gold">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {rating.toFixed(1)}
          </span>
        ) : (
          <span className="text-xs text-text-muted">General specimen</span>
        )}
        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent-cyan transition hover:underline"
          >
            Visit
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-text-muted group-hover:text-text-primary">
            Details
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </article>
  );
}

export interface CategoryCardProps {
  name: string;
  description: string;
  countLabel: string;
  icon: ReactNode;
  className?: string;
}

export function CategoryCard({
  name,
  description,
  countLabel,
  icon,
  className,
}: CategoryCardProps) {
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface-card p-5 transition-all duration-200 ease-[var(--oa-ease-standard)] hover:-translate-y-0.5 hover:border-accent-cyan/60 hover:shadow-glow-cyan",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-strong/60 bg-brand-primary-soft text-brand-primary transition group-hover:text-accent-cyan"
          aria-hidden="true"
        >
          {icon}
        </span>
        <span className="oa-tabular font-mono text-xs text-text-muted">
          {countLabel}
        </span>
      </div>
      <h3 className="mt-4 text-base font-semibold text-text-primary">{name}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
        {description}
      </p>
    </article>
  );
}

export interface FeaturedCardProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function FeaturedCard({
  eyebrow,
  title,
  description,
  action,
  className,
}: FeaturedCardProps) {
  return (
    <article
      className={cn(
        "oa-gradient-cosmic relative overflow-hidden rounded-xl border border-border-strong/70 p-6 shadow-card sm:p-7",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="oa-gradient-brand absolute inset-x-0 top-0 h-1"
      />
      <div className="relative flex h-full flex-col justify-between gap-5">
        <div className="space-y-2">
          <Badge variant="gold" icon={<Sparkles className="h-3 w-3" />}>
            {eyebrow}
          </Badge>
          <h3 className="text-[length:var(--oa-text-h2)] font-semibold tracking-tight text-text-primary">
            {title}
          </h3>
          <p className="max-w-xl text-sm leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>
        {action && <div>{action}</div>}
      </div>
    </article>
  );
}

export interface PlatformCardProps {
  name: string;
  type: string;
  regions: string;
  pricingModel: string;
  status?: StatusKind;
  className?: string;
}

export function PlatformCard({
  name,
  type,
  regions,
  pricingModel,
  status = "online",
  className,
}: PlatformCardProps) {
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-lg border border-border bg-surface-card p-5 transition-all duration-200 hover:border-border-strong hover:shadow-card",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-text-primary">{name}</h3>
          <p className="text-xs text-text-muted">{type}</p>
        </div>
        <StatusBadge status={status} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border-subtle pt-3.5 text-xs">
        <div>
          <dt className="text-text-muted">Availability</dt>
          <dd className="mt-0.5 font-medium text-text-primary">{regions}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Access Model</dt>
          <dd className="mt-0.5 font-medium text-text-primary">{pricingModel}</dd>
        </div>
      </dl>
    </article>
  );
}

export interface GameCardProps {
  title: string;
  genre: string;
  platforms: readonly string[];
  rating: number;
  className?: string;
}

export function GameCard({
  title,
  genre,
  platforms,
  rating,
  className,
}: GameCardProps) {
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-lg border border-border bg-surface-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-secondary/60 hover:shadow-glow-violet",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Badge variant="violet">{genre}</Badge>
        <span className="oa-tabular inline-flex items-center gap-1 text-xs font-medium text-accent-gold">
          <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {rating.toFixed(1)}
        </span>
      </div>
      <h3 className="mt-3 text-base font-semibold text-text-primary">{title}</h3>
      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {platforms.map((platform) => (
          <span
            key={platform}
            className="rounded border border-border-subtle bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-text-secondary"
          >
            {platform}
          </span>
        ))}
      </div>
    </article>
  );
}

export interface CollectionCardProps {
  title: string;
  curator: string;
  itemCount: number;
  description: string;
  className?: string;
}

export function CollectionCard({
  title,
  curator,
  itemCount,
  description,
  className,
}: CollectionCardProps) {
  return (
    <article
      className={cn(
        "oa-gradient-card flex h-full flex-col rounded-lg border border-border-strong/60 p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-mint/60",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
        <span className="inline-flex items-center gap-1.5 text-accent-mint">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Collection
        </span>
        <span className="oa-tabular font-mono">{itemCount} items</span>
      </div>
      <h3 className="mt-3 text-base font-semibold text-text-primary">{title}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-text-secondary">
        {description}
      </p>
      <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-text-muted">
        <span>Curated by {curator}</span>
        <Bookmark className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
      </div>
    </article>
  );
}
