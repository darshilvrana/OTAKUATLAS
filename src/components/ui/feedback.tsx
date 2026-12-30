import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant =
  | "neutral"
  | "brand"
  | "violet"
  | "cyan"
  | "mint"
  | "gold"
  | "error"
  | "warning";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-surface-elevated text-text-secondary border-border",
  brand: "bg-brand-primary-soft text-brand-primary border-brand-primary/30",
  violet:
    "bg-brand-secondary-soft text-brand-secondary border-brand-secondary/30",
  cyan: "bg-accent-cyan-soft text-accent-cyan border-accent-cyan/30",
  mint: "bg-accent-mint-soft text-accent-mint border-accent-mint/30",
  gold: "bg-accent-gold-soft text-accent-gold border-accent-gold/30",
  error: "bg-status-error-soft text-status-error border-status-error/30",
  warning: "bg-status-warning-soft text-status-warning border-status-warning/30",
};

export function Badge({
  variant = "neutral",
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}

export type StatusKind = "verified" | "online" | "pending" | "offline" | "beta";

const STATUS_META: Record<
  StatusKind,
  { label: string; dot: string; variant: BadgeVariant }
> = {
  verified: {
    label: "Verified",
    dot: "bg-accent-mint",
    variant: "mint",
  },
  online: {
    label: "Online",
    dot: "bg-status-success",
    variant: "mint",
  },
  pending: {
    label: "Pending",
    dot: "bg-status-warning",
    variant: "warning",
  },
  offline: {
    label: "Unavailable",
    dot: "bg-status-error",
    variant: "error",
  },
  beta: {
    label: "Preview",
    dot: "bg-accent-cyan",
    variant: "cyan",
  },
};

export interface StatusBadgeProps {
  status: StatusKind;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <Badge
      variant={meta.variant}
      className={className}
      icon={<span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />}
    >
      {label ?? meta.label}
    </Badge>
  );
}

export interface TooltipProps {
  content: string;
  children: ReactNode;
  className?: string;
}

/**
 * Pure CSS hover + focus-within tooltip (zero JS overhead).
 * Never put critical-only instructions inside a tooltip on touch devices.
 */
export function Tooltip({ content, children, className }: TooltipProps) {
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-[var(--oa-z-dropdown)] mb-2 -translate-x-1/2 rounded-md border border-border-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium whitespace-nowrap text-text-primary opacity-0 shadow-floating transition-opacity duration-150 group-focus-within/tip:opacity-100 group-hover/tip:opacity-100"
      >
        {content}
      </span>
    </span>
  );
}

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("oa-skeleton rounded-md", className)}
      {...props}
    />
  );
}

export interface StateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function LoadingState({
  title = "Loading...",
  description,
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-border-subtle bg-surface-card/60 px-6 py-10 text-center",
        className,
      )}
    >
      <Loader2
        className="h-6 w-6 animate-spin text-accent-cyan"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm font-medium text-text-primary">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-text-muted">{description}</p>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: StateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-bg-secondary/60 px-6 py-10 text-center",
        className,
      )}
    >
      <span
        className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-elevated text-text-secondary"
        aria-hidden="true"
      >
        {icon ?? <Inbox className="h-5 w-5" />}
      </span>
      <h3 className="mt-3 text-sm font-semibold text-text-primary">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-text-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  action,
  icon,
  className,
}: StateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-status-error/35 bg-status-error-soft px-6 py-10 text-center",
        className,
      )}
    >
      <span
        className="flex h-11 w-11 items-center justify-center rounded-full border border-status-error/35 bg-surface-card text-status-error"
        aria-hidden="true"
      >
        {icon ?? <AlertTriangle className="h-5 w-5" />}
      </span>
      <h3 className="mt-3 text-sm font-semibold text-text-primary">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-text-secondary">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
