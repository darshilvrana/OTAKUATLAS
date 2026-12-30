import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export function MainContainer({
  id = "main-content",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <main
      id={id}
      tabIndex={-1}
      className={cn("min-w-0 flex-1 focus:outline-none", className)}
      {...props}
    >
      {children}
    </main>
  );
}

export function PageContainer({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[var(--oa-container-max)] pl-[max(var(--oa-space-gutter),var(--oa-safe-left))] pr-[max(var(--oa-space-gutter),var(--oa-safe-right))]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function SectionContainer({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn("py-[var(--oa-space-section-y)]", className)}
      {...props}
    >
      {children}
    </section>
  );
}
