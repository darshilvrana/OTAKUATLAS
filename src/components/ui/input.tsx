"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/config";
import { cn } from "@/lib/utils/cn";

interface FieldWrapperProps {
  id: string;
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

function FieldWrapper({
  id,
  label,
  helperText,
  error,
  required,
  className,
  children,
}: FieldWrapperProps) {
  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label && (
        <label
          htmlFor={id}
          className="text-xs font-medium tracking-wide text-text-secondary"
        >
          {label}
          {required && (
            <span className="ml-1 text-status-error" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-status-error" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-help`} className="text-xs text-text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Single crisp focus ring across all form controls (`focus-visible:outline-none`
 * suppresses the global base outline so two cyan rings never stack together).
 */
const CONTROL_BASE =
  "w-full rounded-md border border-border bg-surface-card text-base md:text-sm text-text-primary placeholder:text-text-muted transition-all duration-150 ease-[var(--oa-ease-standard)] hover:border-border-strong focus:border-accent-cyan focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-accent-cyan/20 disabled:cursor-not-allowed disabled:opacity-50";

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  wrapperClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

export function TextInput({
  id,
  label,
  helperText,
  error,
  leftIcon,
  rightSlot,
  required,
  className,
  wrapperClassName,
  ref,
  ...props
}: TextInputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const describedBy = error
    ? `${fieldId}-error`
    : helperText
      ? `${fieldId}-help`
      : undefined;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3 z-10 text-text-muted"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            CONTROL_BASE,
            "h-11 min-h-[44px] px-3.5 md:h-10 md:min-h-[40px]",
            leftIcon && "pl-10",
            rightSlot && "pr-11",
            error &&
              "border-status-error focus:border-status-error focus:ring-status-error/20",
            className,
          )}
          {...props}
        />
        {rightSlot && (
          <span className="absolute right-1.5 z-10 flex items-center">
            {rightSlot}
          </span>
        )}
      </div>
    </FieldWrapper>
  );
}

export interface SearchInputProps
  extends Omit<TextInputProps, "type" | "leftIcon" | "rightSlot"> {
  onClear?: () => void;
}

export function SearchInput({
  value,
  onClear,
  placeholder = "Search anime, manga, novels, games...",
  spellCheck = false,
  autoComplete = "off",
  autoCorrect = "off",
  autoCapitalize = "none",
  ...props
}: SearchInputProps) {
  const hasValue = typeof value === "string" ? value.length > 0 : Boolean(value);

  return (
    <TextInput
      type="search"
      value={value}
      placeholder={placeholder}
      spellCheck={spellCheck}
      autoComplete={autoComplete}
      autoCorrect={autoCorrect}
      autoCapitalize={autoCapitalize}
      leftIcon={<Search className="h-4 w-4" />}
      rightSlot={
        hasValue && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan/40"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : undefined
      }
      {...props}
    />
  );
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  wrapperClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({
  id,
  label,
  helperText,
  error,
  required,
  className,
  wrapperClassName,
  rows = 4,
  ref,
  ...props
}: TextareaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const describedBy = error
    ? `${fieldId}-error`
    : helperText
      ? `${fieldId}-help`
      : undefined;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          CONTROL_BASE,
          "min-h-[96px] resize-y px-3.5 py-2.5",
          error &&
            "border-status-error focus:border-status-error focus:ring-status-error/20",
          className,
        )}
        {...props}
      />
    </FieldWrapper>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  helperText?: string;
  error?: string;
  options: readonly SelectOption[];
  placeholder?: string;
  wrapperClassName?: string;
  ref?: Ref<HTMLSelectElement>;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Custom accessible listbox dropdown replacing native OS `<select>` popups
 * across OtakuAtlas while preserving the exact `SelectProps` API.
 *
 * - Portaled to `document.body` so modals/cards never clip the popup.
 * - Theme-matched surface, soft cyan selection check, thin `.oa-scrollbar`.
 * - Flip-up collision handling + full keyboard navigation + type-ahead.
 * - Single crisp focus ring matching TextInput/SearchInput.
 */
export function Select({
  id,
  name,
  label,
  helperText,
  error,
  options,
  placeholder,
  required,
  disabled = false,
  className,
  wrapperClassName,
  value,
  defaultValue,
  onChange,
  "aria-label": ariaLabel,
  ref,
}: SelectProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const listboxId = `${fieldId}-listbox`;
  const describedBy = error
    ? `${fieldId}-error`
    : helperText
      ? `${fieldId}-help`
      : undefined;

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(() => {
    if (defaultValue !== undefined) return String(defaultValue);
    return options[0]?.value ?? "";
  });

  const currentValue = isControlled ? String(value) : internalValue;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [mounted, setMounted] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const typeAheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: "",
    timer: null,
  });

  useEffect(() => {
    const idTimer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(idTimer);
  }, []);

  const selectedIndex = useMemo(
    () => options.findIndex((o) => o.value === currentValue),
    [options, currentValue],
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const gap = 6;
    const margin = 12;
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const estimatedHeight = Math.min(288, options.length * 40 + 12);
    const openUpward = spaceBelow < Math.min(200, estimatedHeight) && spaceAbove > spaceBelow;
    const available = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(288, available));
    const width = Math.min(Math.max(rect.width, 160), window.innerWidth - margin * 2);
    const left = Math.min(
      Math.max(margin, rect.left),
      window.innerWidth - width - margin,
    );

    setCoords({
      top: openUpward ? rect.top - gap : rect.bottom + gap,
      left,
      width,
      maxHeight,
      openUpward,
    });
  }, [options.length]);

  useIsomorphicLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  // Outside click & Escape dismissal
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Keep keyboard-highlighted option scrolled into view
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const commitValue = useCallback(
    (nextVal: string) => {
      if (!isControlled) setInternalValue(nextVal);
      if (onChange) {
        const synthetic = {
          target: { value: nextVal, name: name ?? "" },
          currentTarget: { value: nextVal, name: name ?? "" },
        } as unknown as ChangeEvent<HTMLSelectElement>;
        onChange(synthetic);
      }
      setOpen(false);
      triggerRef.current?.focus();
    },
    [isControlled, name, onChange],
  );

  const findNextEnabled = useCallback(
    (startIndex: number, step: 1 | -1) => {
      if (options.length === 0) return -1;
      for (let i = 0; i < options.length; i++) {
        const idx = (startIndex + step * i + options.length) % options.length;
        if (!options[idx]?.disabled) return idx;
      }
      return -1;
    },
    [options],
  );

  const openMenu = useCallback(() => {
    if (disabled || options.length === 0) return;
    const initial =
      selectedIndex >= 0 && !options[selectedIndex]?.disabled
        ? selectedIndex
        : findNextEnabled(0, 1);
    setActiveIndex(initial);
    setOpen(true);
  }, [disabled, options, selectedIndex, findNextEnabled]);

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) openMenu();
      else setActiveIndex((prev) => findNextEnabled(prev + 1, 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      else setActiveIndex((prev) => findNextEnabled(prev - 1, -1));
      return;
    }
    if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(findNextEnabled(0, 1));
      return;
    }
    if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(findNextEnabled(options.length - 1, -1));
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else if (activeIndex >= 0) {
        const opt = options[activeIndex];
        if (opt && !opt.disabled) commitValue(opt.value);
      }
      return;
    }
    if (event.key === "Tab" && open) {
      setOpen(false);
      return;
    }

    // Simple type-ahead jump
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (typeAheadRef.current.timer) window.clearTimeout(typeAheadRef.current.timer);
      typeAheadRef.current.buffer += event.key.toLowerCase();
      const query = typeAheadRef.current.buffer;
      const matchIdx = options.findIndex(
        (opt) => !opt.disabled && opt.label.toLowerCase().startsWith(query),
      );
      if (matchIdx >= 0) {
        if (open) setActiveIndex(matchIdx);
        else commitValue(options[matchIdx]!.value);
      }
      typeAheadRef.current.timer = window.setTimeout(() => {
        typeAheadRef.current.buffer = "";
      }, 500);
    }
  };

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      {/* Hidden native input preserves standard form data & ref compatibility */}
      {(name || ref) && (
        <input
          type="hidden"
          name={name}
          value={currentValue}
          ref={ref as unknown as Ref<HTMLInputElement>}
        />
      )}

      <div className="relative">
        <button
          id={fieldId}
          ref={triggerRef}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-activedescendant={
            open && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
          }
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={handleTriggerKeyDown}
          className={cn(
            CONTROL_BASE,
            "flex h-11 min-h-[44px] cursor-pointer items-center justify-between gap-2 px-3.5 text-left md:h-10 md:min-h-[40px]",
            open && "border-accent-cyan ring-2 ring-accent-cyan/20",
            error &&
              "border-status-error focus:border-status-error focus:ring-status-error/20",
            className,
          )}
        >
          <span
            className={cn(
              "truncate",
              !selectedOption && "text-text-muted",
            )}
          >
            {selectedOption?.label ?? placeholder ?? "Select an option"}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 ease-[var(--oa-ease-standard)]",
              open && "rotate-180 text-accent-cyan",
            )}
            aria-hidden="true"
          />
        </button>
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.ul
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-label={label ?? ariaLabel ?? "Options"}
                initial={{
                  opacity: 0,
                  y: coords.openUpward ? 6 : -6,
                  scale: 0.985,
                }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  y: coords.openUpward ? 4 : -4,
                  scale: 0.985,
                }}
                transition={{
                  duration: MOTION_DURATION.micro,
                  ease: MOTION_EASE.emphasized,
                }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  maxHeight: coords.maxHeight,
                  transform: coords.openUpward ? "translateY(-100%)" : undefined,
                  transformOrigin: coords.openUpward ? "bottom center" : "top center",
                  zIndex: "calc(var(--oa-z-toast) + 10)",
                }}
                className="oa-scrollbar overflow-y-auto rounded-xl border border-border-strong bg-surface-card p-1.5 shadow-floating backdrop-blur-md"
              >
                {options.map((opt, idx) => {
                  const isSelected = opt.value === currentValue;
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={`${opt.value}-${idx}`}
                      id={`${listboxId}-opt-${idx}`}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled || undefined}
                      onMouseEnter={() => {
                        if (!opt.disabled) setActiveIndex(idx);
                      }}
                      onClick={() => {
                        if (!opt.disabled) commitValue(opt.value);
                      }}
                      className={cn(
                        "flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors select-none",
                        opt.disabled && "cursor-not-allowed opacity-45",
                        isSelected
                          ? "bg-brand-primary-soft font-medium text-text-primary"
                          : isActive
                            ? "bg-surface-elevated text-text-primary"
                            : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-accent-cyan"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </FieldWrapper>
  );
}

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: string;
  ref?: Ref<HTMLInputElement>;
}

export function Checkbox({
  id,
  label,
  description,
  className,
  disabled,
  ref,
  ...props
}: CheckboxProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <label
      htmlFor={fieldId}
      className={cn(
        "flex cursor-pointer items-start gap-3 select-none",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <input
        ref={ref}
        id={fieldId}
        type="checkbox"
        disabled={disabled}
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border border-border-strong bg-surface-card accent-brand-primary transition"
        {...props}
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-text-primary">{label}</span>
        {description && (
          <span className="text-xs text-text-muted">{description}</span>
        )}
      </span>
    </label>
  );
}

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: string;
  ref?: Ref<HTMLInputElement>;
}

export function Radio({
  id,
  label,
  description,
  className,
  disabled,
  ref,
  ...props
}: RadioProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <label
      htmlFor={fieldId}
      className={cn(
        "flex cursor-pointer items-start gap-3 select-none",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <input
        ref={ref}
        id={fieldId}
        type="radio"
        disabled={disabled}
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer border border-border-strong bg-surface-card accent-brand-primary transition"
        {...props}
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-text-primary">{label}</span>
        {description && (
          <span className="text-xs text-text-muted">{description}</span>
        )}
      </span>
    </label>
  );
}

export interface SwitchProps {
  id?: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  className,
}: SwitchProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4",
        disabled && "opacity-50",
        className,
      )}
    >
      <div className="flex flex-col">
        <label
          htmlFor={fieldId}
          className="cursor-pointer text-sm font-medium text-text-primary"
        >
          {label}
        </label>
        {description && (
          <span className="text-xs text-text-muted">{description}</span>
        )}
      </div>
      <button
        id={fieldId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ease-[var(--oa-ease-standard)] disabled:cursor-not-allowed",
          checked
            ? "border-brand-primary bg-brand-primary shadow-glow-indigo"
            : "border-border-strong bg-surface-elevated",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--oa-ease-emphasized)]",
            checked ? "translate-x-[21px]" : "translate-x-[2px]",
          )}
        />
      </button>
    </div>
  );
}
