import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export function Card({
  className,
  padded = true,
  children,
  ...props
}: SurfaceProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-surface-card text-text-primary shadow-subtle",
        padded && "p-[var(--oa-space-card)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function GlassCard({
  className,
  padded = true,
  children,
  ...props
}: SurfaceProps) {
  return (
    <div
      className={cn(
        "oa-glass rounded-lg border border-border-subtle text-text-primary shadow-card",
        padded && "p-[var(--oa-space-card)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function ElevatedCard({
  className,
  padded = true,
  children,
  ...props
}: SurfaceProps) {
  return (
    <div
      className={cn(
        "oa-gradient-card rounded-lg border border-border-strong/70 text-text-primary shadow-card",
        padded && "p-[var(--oa-space-card)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function InteractiveCard({
  className,
  padded = true,
  children,
  ...props
}: SurfaceProps) {
  return (
    <div
      className={cn(
        "group relative rounded-lg border border-border bg-surface-card text-text-primary shadow-subtle transition-all duration-200 ease-[var(--oa-ease-standard)] hover:-translate-y-0.5 hover:border-brand-primary/60 hover:shadow-glow-indigo",
        padded && "p-[var(--oa-space-card)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Panel({
  className,
  padded = true,
  children,
  ...props
}: SurfaceProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border-subtle bg-bg-secondary text-text-primary",
        padded && "p-5 sm:p-6",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  className,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        isCentered
          ? "items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl space-y-1.5", isCentered && "mx-auto")}>
        {eyebrow && (
          <p className="font-mono text-xs font-medium tracking-[0.16em] text-accent-cyan uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="text-[length:var(--oa-text-h2)] font-semibold tracking-tight text-text-primary">
          {title}
        </h2>
        {description && (
          <p className="text-sm leading-relaxed text-text-secondary sm:text-[15px]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
}

export function Divider({ label, className, ...props }: DividerProps) {
  if (!label) {
    return (
      <div
        role="separator"
        className={cn("h-px w-full bg-border-subtle", className)}
        {...props}
      />
    );
  }

  return (
    <div
      role="separator"
      className={cn("flex items-center gap-3", className)}
      {...props}
    >
      <span className="h-px flex-1 bg-border-subtle" />
      <span className="font-mono text-[11px] tracking-[0.14em] text-text-muted uppercase">
        {label}
      </span>
      <span className="h-px flex-1 bg-border-subtle" />
    </div>
  );
}
