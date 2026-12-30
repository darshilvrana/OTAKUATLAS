"use client";

import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Clock,
  Info,
  Layers,
  MonitorSmartphone,
} from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { ACCENT_STYLES } from "@/components/home/accent-styles";
import { SpotlightSurface } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { useLocalBookmarks } from "@/hooks/use-local-bookmarks";
import { getSafeExternalHref } from "@/lib/security/url";
import { cn } from "@/lib/utils/cn";
import type {
  DirectoryCategory,
  DirectoryCollection,
  DirectoryListing,
} from "@/types/directory";
import { CategoryIcon } from "./category-icon";

/**
 * Transparent status notice reminding visitors when a section contains
 * illustrative preview slots instead of verified database entries.
 */
export function PreviewNoticeBanner({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-accent-gold/30 bg-accent-gold-soft px-4 py-3 text-xs leading-relaxed text-text-secondary",
        className,
      )}
    >
      <Info
        className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold"
        aria-hidden="true"
      />
      <span>{message}</span>
    </div>
  );
}

/**
 * Bookmark toggle button backed strictly by temporary local browser storage
 * (no account required, no cross-device sync claimed).
 */
export function LocalBookmarkButton({
  listingId,
  listingName,
  className,
}: {
  listingId: string;
  listingName: string;
  className?: string;
}) {
  const { isSaved, toggle } = useLocalBookmarks();
  const { push } = useToast();
  const saved = isSaved(listingId);

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      transition={{ type: "spring", stiffness: 500, damping: 24 }}
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${listingName} from local bookmarks`
          : `Save ${listingName} to local bookmarks preview`
      }
      onClick={() => {
        toggle(listingId);
        push({
          title: saved ? "Removed from local preview" : "Saved locally in browser",
          description: saved
            ? `"${listingName}" was removed from this browser's bookmark preview.`
            : "Local-only preview — does not sync across devices.",
          variant: saved ? "info" : "success",
        });
      }}
      className={cn(
        "inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors md:h-9 md:w-9",
        saved
          ? "border-accent-mint/50 bg-accent-mint-soft text-accent-mint"
          : "border-border bg-surface-elevated/70 text-text-muted hover:border-border-strong hover:text-text-primary",
        className,
      )}
    >
      {saved ? (
        <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Bookmark className="h-4 w-4" aria-hidden="true" />
      )}
    </motion.button>
  );
}

function getRightsLabel(rights?: DirectoryListing["rightsStatus"]): string | null {
  switch (rights) {
    case "OFFICIAL_PUBLISHER":
      return "Official Publisher";
    case "LICENSED_DISTRIBUTOR":
      return "Licensed";
    case "OFFICIAL_STUDIO_OR_DEVELOPER":
      return "Official Studio";
    case "INDEPENDENT_CREATOR_PLATFORM":
      return "Creator Platform";
    case "COMMUNITY_PLATFORM":
      return "Community";
    case "REFERENCE_DATABASE":
      return "Reference DB";
    default:
      return null;
  }
}

export function DirectoryListingCard({
  item,
  showBookmark = true,
  className,
}: {
  item: DirectoryListing;
  showBookmark?: boolean;
  className?: string;
}) {
  const accent = ACCENT_STYLES[item.accent];
  const safeHref = item.officialUrl ? getSafeExternalHref(item.officialUrl) : null;
  const rightsLabel = item.isRealDirectory ? getRightsLabel(item.rightsStatus) : null;

  return (
    <article
      className={cn(
        "group flex h-full flex-col rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5",
        accent.borderHover,
        accent.glowHover,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-bold tracking-wider",
              accent.softBg,
              accent.ring,
              accent.text,
            )}
          >
            {item.monogram}
          </span>
          <div className="min-w-0">
            <p className="truncate font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
              {item.subcategory}
            </p>
            <h3 className="line-clamp-1 text-base font-semibold text-text-primary">
              <Link
                href={`/item/${item.slug}`}
                className="transition-colors hover:text-accent-cyan"
              >
                {item.name}
              </Link>
            </h3>
          </div>
        </div>
        {showBookmark && (
          <LocalBookmarkButton listingId={item.id} listingName={item.name} />
        )}
      </div>

      <p className="mt-3.5 flex-1 text-sm leading-relaxed text-text-secondary">
        {item.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <MonitorSmartphone
          className="h-3.5 w-3.5 text-text-muted"
          aria-hidden="true"
        />
        {item.supportedPlatforms.slice(0, 4).map((platform) => (
          <span
            key={platform}
            className="rounded border border-border-subtle bg-bg-secondary px-2 py-0.5 font-mono text-[10px] text-text-secondary"
          >
            {platform}
          </span>
        ))}
        {rightsLabel && (
          <span className="rounded border border-border-subtle bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-text-muted">
            {rightsLabel}
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border-subtle pt-3 text-[11px]">
        <div>
          <dt className="text-text-muted">Access Model</dt>
          <dd className="font-medium text-text-primary">{item.pricingModel}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Account</dt>
          <dd className="font-medium text-text-primary">
            {item.registrationRequired}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
        <Badge
          variant={
            item.verificationStatus === "verified"
              ? "mint"
              : item.isRealDirectory
                ? "warning"
                : "neutral"
          }
        >
          {item.verificationStatus === "illustrative"
            ? "Illustrative Slot"
            : item.verificationStatus === "verified"
              ? "Live Verified"
              : "Manual Check"}
        </Badge>
        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex items-center gap-1 text-xs font-medium hover:underline",
              accent.text,
            )}
          >
            Official Site
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="font-mono text-[10px] text-text-muted uppercase">
            URL pending
          </span>
        )}
      </div>
    </article>
  );
}

export function FeaturedDirectoryCard({
  item,
  className,
}: {
  item: DirectoryListing;
  className?: string;
}) {
  const accent = ACCENT_STYLES[item.accent];
  const safeHref = item.officialUrl ? getSafeExternalHref(item.officialUrl) : null;
  const rightsLabel = item.isRealDirectory ? getRightsLabel(item.rightsStatus) : null;

  return (
    <SpotlightSurface className="rounded-2xl">
      <article
        className={cn(
          "oa-gradient-card relative flex h-full flex-col overflow-hidden rounded-2xl border border-border-strong/75 p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5",
          accent.borderHover,
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="oa-gradient-brand absolute inset-x-0 top-0 h-1"
        />
        <div className="flex items-start justify-between gap-3">
          <Badge variant={item.isRealDirectory ? "cyan" : "gold"}>
            {item.isRealDirectory
              ? rightsLabel ?? "Curated Directory"
              : "Featured Preview"}
          </Badge>
          <LocalBookmarkButton listingId={item.id} listingName={item.name} />
        </div>

        <h3 className="mt-4 font-display text-xl font-semibold text-text-primary">
          <Link href={`/item/${item.slug}`} className="hover:text-accent-cyan">
            {item.name}
          </Link>
        </h3>
        <p className="mt-1 font-mono text-[11px] tracking-[0.12em] text-text-muted uppercase">
          {item.category}
          {item.normalizedDomain ? ` · ${item.normalizedDomain}` : ""}
        </p>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-text-secondary">
          {item.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {item.features.map((feat) => (
            <Badge key={feat} variant="neutral">
              {feat}
            </Badge>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-border-subtle pt-3.5 text-xs">
          <span className="text-text-muted">
            {item.pricingModel} · {item.registrationRequired} account
          </span>
          {safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-accent-cyan hover:underline"
            >
              Visit Official Site
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="font-mono text-[10px] text-accent-gold uppercase">
              Illustrative
            </span>
          )}
        </div>
      </article>
    </SpotlightSurface>
  );
}

export function TrendingDirectoryCard({
  item,
  index,
}: {
  item: DirectoryListing;
  index: number;
}) {
  const accent = ACCENT_STYLES[item.accent];
  const label = String(index + 1).padStart(2, "0");

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 sm:flex-row sm:items-center",
        accent.borderHover,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "oa-tabular flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border font-display text-lg font-bold",
          accent.softBg,
          accent.ring,
          accent.text,
        )}
      >
        {label}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
            {item.category}
          </span>
          <Badge variant="violet">Editorial Preview</Badge>
        </div>
        <h3 className="text-base font-semibold text-text-primary">{item.name}</h3>
        <p className="text-sm leading-relaxed text-text-secondary">
          {item.description}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
        <LocalBookmarkButton listingId={item.id} listingName={item.name} />
      </div>
    </article>
  );
}

export function NewDirectoryCard({
  item,
  timestampMode = "created",
}: {
  item: DirectoryListing;
  timestampMode?: "created" | "updated";
}) {
  const accent = ACCENT_STYLES[item.accent];
  const rawDate = timestampMode === "updated" ? item.updatedAt : item.createdAt;
  const formattedDate = rawDate
    ? new Date(rawDate).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;
  const safeHref = item.officialUrl ? getSafeExternalHref(item.officialUrl) : null;

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5",
        accent.borderHover,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-accent-mint uppercase">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {formattedDate ?? (item.lastCheckedAt ? `Checked ${item.lastCheckedAt}` : "Date pending DB")}
        </span>
        <Badge
          variant={
            item.verificationStatus === "verified"
              ? "mint"
              : item.isRealDirectory
                ? "warning"
                : "neutral"
          }
        >
          {item.verificationStatus === "verified"
            ? "Live Verified"
            : item.isRealDirectory
              ? "Manual Check"
              : "Preview"}
        </Badge>
      </div>
      <h3 className="mt-3 font-display text-base font-semibold text-text-primary">
        <Link href={`/item/${item.slug}`} className="hover:text-accent-cyan">
          {item.name}
        </Link>
      </h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-text-secondary">
        {item.description}
      </p>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3 text-xs">
        <span className="truncate text-text-muted">{item.category}</span>
        <div className="flex items-center gap-2">
          {safeHref && (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-accent-cyan hover:underline"
            >
              Visit
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
          <LocalBookmarkButton listingId={item.id} listingName={item.name} />
        </div>
      </div>
    </article>
  );
}

export function DiscoveryCategoryTile({
  category,
}: {
  category: DirectoryCategory;
}) {
  const accent = ACCENT_STYLES[category.accent];

  return (
    <Link
      href={category.href}
      className={cn(
        "group flex h-full flex-col rounded-xl border border-border bg-surface-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5",
        accent.borderHover,
        accent.glowHover,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border",
            accent.softBg,
            accent.ring,
            accent.text,
          )}
        >
          <CategoryIcon iconKey={category.iconKey} />
        </span>
        <ArrowUpRight
          className={cn(
            "h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
            accent.text,
          )}
          aria-hidden="true"
        />
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-text-primary">
        {category.title}
      </h3>
      <p className="mt-1.5 flex-1 text-xs leading-relaxed text-text-secondary sm:text-sm">
        {category.description}
      </p>
      <span className="mt-4 font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
        {category.group}
      </span>
    </Link>
  );
}

export function EditorialCollectionCard({
  collection,
  onSelect,
}: {
  collection: DirectoryCollection;
  onSelect?: (collection: DirectoryCollection) => void;
}) {
  const accent = ACCENT_STYLES[collection.accent];
  const inner = (
    <>
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-bg-secondary">
        <Image
          src={collection.coverImage}
          alt={collection.coverAlt}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-[var(--oa-ease-emphasized)] group-hover:scale-[1.05]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-card via-surface-card/15 to-transparent"
        />
        <span
          className={cn(
            "absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-bg-main/80 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase backdrop-blur-md",
            accent.text,
          )}
        >
          <Layers className="h-3 w-3" aria-hidden="true" />
          {collection.statusLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-[10px] tracking-[0.12em] text-text-muted uppercase">
          {collection.category}
          {collection.entryCount !== null
            ? ` · ${collection.entryCount} entries`
            : " · Count pending"}
        </p>
        <h3 className="mt-1.5 font-display text-lg font-semibold text-text-primary">
          {collection.title}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-text-secondary">
          {collection.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {collection.focusTags.map((tag) => (
            <Badge key={tag} variant="neutral">
              {tag}
            </Badge>
          ))}
        </div>
        <div
          className={cn(
            "mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs font-medium",
            accent.text,
          )}
        >
          <span>{onSelect ? "Preview Collection" : "Explore Realm"}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </div>
      </div>
    </>
  );

  const sharedClass = cn(
    "group flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-surface-card text-left shadow-subtle transition-all duration-200 hover:-translate-y-0.5",
    accent.borderHover,
    accent.glowHover,
  );

  if (onSelect) {
    return (
      <button type="button" onClick={() => onSelect(collection)} className={cn(sharedClass, "cursor-pointer")}>
        {inner}
      </button>
    );
  }

  return (
    <Link href={collection.targetHref} className={sharedClass}>
      {inner}
    </Link>
  );
}
