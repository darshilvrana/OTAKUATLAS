"use client";

import { ChevronDown, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useBodyScrollLock, useDismiss, useFocusTrap } from "@/hooks/use-dismiss";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING, VARIANTS } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}

const DIALOG_WIDTHS = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useBodyScrollLock(open);
  useDismiss(panelRef, open, onClose);
  useFocusTrap(panelRef, open, { initialFocusRef: closeButtonRef });

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[var(--oa-z-modal)] flex items-center justify-center p-4"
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
            ref={panelRef}
            variants={VARIANTS.scaleIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            className={cn(
              "relative z-10 flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden rounded-xl border border-border-strong bg-surface-card text-text-primary shadow-modal sm:max-h-[min(86dvh,42rem)]",
              DIALOG_WIDTHS[size],
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
              <div className="space-y-1">
                <h2 id={titleId} className="text-lg font-semibold text-text-primary">
                  {title}
                </h2>
                {description && (
                  <p id={descriptionId} className="text-xs text-text-secondary">
                    {description}
                  </p>
                )}
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition hover:bg-surface-elevated hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle bg-bg-secondary/60 px-5 py-3.5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export interface DropdownProps {
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    "aria-expanded": boolean;
    "aria-haspopup": "menu";
  }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "left" | "right";
  className?: string;
}

export function Dropdown({
  trigger,
  children,
  align = "right",
  className,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((prev) => !prev), []);

  useDismiss(wrapperRef, open, close);

  return (
    <div ref={wrapperRef} className={cn("relative inline-flex", className)}>
      {trigger({
        open,
        toggle,
        "aria-expanded": open,
        "aria-haspopup": "menu",
      })}
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            variants={VARIANTS.scaleIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
            className={cn(
              "absolute top-full z-[var(--oa-z-dropdown)] mt-2 min-w-[200px] rounded-lg border border-border-strong bg-surface-card p-1.5 shadow-floating",
              align === "right" ? "right-0" : "left-0",
            )}
          >
            {children(close)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DropdownItem({
  icon,
  children,
  onClick,
  danger = false,
  disabled = false,
}: {
  icon?: ReactNode;
  children: ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors disabled:pointer-events-none disabled:opacity-45",
        danger
          ? "text-status-error hover:bg-status-error-soft"
          : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
      )}
    >
      {icon && (
        <span className="shrink-0 opacity-85" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="truncate">{children}</span>
    </button>
  );
}

export interface PopoverProps {
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    "aria-expanded": boolean;
  }) => ReactNode;
  children: ReactNode;
  align?: "left" | "right";
  className?: string;
}

export function Popover({
  trigger,
  children,
  align = "right",
  className,
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((prev) => !prev), []);

  useDismiss(wrapperRef, open, close);

  return (
    <div ref={wrapperRef} className={cn("relative inline-flex", className)}>
      {trigger({ open, toggle, "aria-expanded": open })}
      <AnimatePresence>
        {open && (
          <motion.div
            variants={VARIANTS.scaleIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
            className={cn(
              "absolute top-full z-[var(--oa-z-dropdown)] mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-border-strong bg-surface-card p-4 text-text-primary shadow-floating",
              align === "right" ? "right-0" : "left-0",
            )}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  content: ReactNode;
}

export interface TabsProps {
  items: readonly TabItem[];
  defaultValue?: string;
  className?: string;
}

export function Tabs({ items, defaultValue, className }: TabsProps) {
  const baseId = useId();
  const [activeId, setActiveId] = useState(defaultValue ?? items[0]?.id ?? "");

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length === 0) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = items[(index + 1) % items.length];
      if (next) setActiveId(next.id);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const prev = items[(index - 1 + items.length) % items.length];
      if (prev) setActiveId(prev.id);
    }
  };

  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div
        role="tablist"
        className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border bg-bg-secondary p-1"
      >
        {items.map((item, idx) => {
          const selected = item.id === activeItem?.id;
          return (
            <button
              key={item.id}
              id={`${baseId}-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(item.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                "relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150",
                selected
                  ? "text-text-primary"
                  : "text-text-muted hover:text-text-primary",
              )}
            >
              {selected && (
                <motion.span
                  layoutId={`${baseId}-active-tab`}
                  transition={MOTION_SPRING.snappy}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-md bg-surface-elevated shadow-subtle"
                />
              )}
              {item.icon && (
                <span className="relative z-10" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        {activeItem && (
          <motion.div
            key={activeItem.id}
            id={`${baseId}-panel-${activeItem.id}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${activeItem.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.standard }}
          >
            {activeItem.content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface AccordionItemProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}

export function ExpandablePanel({
  title,
  defaultOpen = false,
  children,
  className,
}: AccordionItemProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-surface-card",
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-medium text-text-primary transition-colors hover:bg-surface-elevated/60"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-text-muted transition-transform duration-200",
            open && "rotate-180 text-accent-cyan",
          )}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.emphasized }}
            className="overflow-hidden"
          >
            <div className="border-t border-border-subtle px-4 py-3.5 text-sm text-text-secondary">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
