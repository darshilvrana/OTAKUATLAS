"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils/cn";

export type ToastVariant = "info" | "success" | "warning" | "error";

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  push: (toast: ToastInput) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<
  ToastVariant,
  { border: string; icon: ReactNode; accent: string }
> = {
  info: {
    border: "border-accent-cyan/35",
    icon: <Info className="h-4 w-4 text-accent-cyan" />,
    accent: "bg-accent-cyan",
  },
  success: {
    border: "border-status-success/35",
    icon: <CheckCircle2 className="h-4 w-4 text-status-success" />,
    accent: "bg-status-success",
  },
  warning: {
    border: "border-status-warning/35",
    icon: <AlertTriangle className="h-4 w-4 text-status-warning" />,
    accent: "bg-status-warning",
  },
  error: {
    border: "border-status-error/40",
    icon: <XCircle className="h-4 w-4 text-status-error" />,
    accent: "bg-status-error",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    ({ durationMs = 4200, variant = "info", ...rest }: ToastInput) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, ...rest }]);

      if (durationMs > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, durationMs);
      }
    },
    [dismiss],
  );

  const value = useMemo(() => ({ push, dismiss }), [push, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-[calc(var(--oa-safe-bottom)+1rem)] left-4 z-[var(--oa-z-toast)] flex flex-col items-end gap-2.5 sm:left-auto sm:w-full sm:max-w-sm"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant];
          return (
            <div
              key={toast.id}
              role="status"
              className={cn(
                "oa-glass oa-animate-slide-in-right pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-lg border p-3.5 shadow-floating",
                style.border,
              )}
            >
              <span
                aria-hidden="true"
                className={cn("absolute top-0 bottom-0 left-0 w-1", style.accent)}
              />
              <span className="mt-0.5 shrink-0 pl-1" aria-hidden="true">
                {style.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text-primary">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition hover:bg-surface-elevated hover:text-text-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
