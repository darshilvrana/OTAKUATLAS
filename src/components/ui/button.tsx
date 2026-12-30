"use client";

import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-primary text-text-on-brand shadow-subtle hover:bg-brand-primary-hover hover:shadow-glow-indigo active:translate-y-[0.5px]",
  secondary:
    "bg-surface-elevated text-text-primary border border-border hover:border-border-strong hover:bg-brand-primary-soft active:translate-y-[0.5px]",
  outline:
    "bg-transparent text-text-primary border border-border hover:border-accent-cyan/70 hover:text-accent-cyan hover:bg-accent-cyan-soft",
  ghost:
    "bg-transparent text-text-secondary hover:text-text-primary hover:bg-surface-elevated/75",
  destructive:
    "bg-status-error-soft text-status-error border border-status-error/35 hover:bg-status-error/20",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5 rounded-md",
  md: "h-11 min-h-[44px] px-4.5 text-sm gap-2 rounded-md md:h-10 md:min-h-[40px]",
  lg: "h-12 min-h-[44px] px-6 text-sm gap-2.5 rounded-lg",
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  className,
  disabled,
  type = "button",
  children,
  ref,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center font-medium whitespace-nowrap transition-all duration-150 ease-[var(--oa-ease-standard)] select-none disabled:pointer-events-none disabled:opacity-50",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
}

export type SpecificButtonProps = Omit<ButtonProps, "variant">;

export function PrimaryButton(props: SpecificButtonProps) {
  return <Button variant="primary" {...props} />;
}

export function SecondaryButton(props: SpecificButtonProps) {
  return <Button variant="secondary" {...props} />;
}

export function OutlineButton(props: SpecificButtonProps) {
  return <Button variant="outline" {...props} />;
}

export function GhostButton(props: SpecificButtonProps) {
  return <Button variant="ghost" {...props} />;
}

export function DestructiveButton(props: SpecificButtonProps) {
  return <Button variant="destructive" {...props} />;
}

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 w-9 rounded-md",
  md: "h-10 w-10 min-h-[40px] min-w-[40px] rounded-md sm:h-10 sm:w-10",
  lg: "h-11 w-11 min-h-[44px] min-w-[44px] rounded-lg",
};

export function IconButton({
  label,
  icon,
  variant = "ghost",
  size = "md",
  isLoading = false,
  className,
  disabled,
  type = "button",
  ref,
  ...props
}: IconButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center transition-all duration-150 ease-[var(--oa-ease-standard)] select-none disabled:pointer-events-none disabled:opacity-50",
        VARIANT_CLASSES[variant],
        ICON_SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        icon
      )}
    </button>
  );
}
