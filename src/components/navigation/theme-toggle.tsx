"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
import { Dropdown } from "@/components/ui/overlay";
import { cn } from "@/lib/utils/cn";
import type { ThemeMode } from "@/lib/theme/theme-script";

const OPTIONS: Array<{
  mode: ThemeMode;
  label: string;
  icon: typeof Moon;
}> = [
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "light", label: "Light", icon: Sun },
  { mode: "system", label: "System", icon: Monitor },
];

export function ThemeToggle({ compact = true }: { compact?: boolean }) {
  const { mode, resolvedTheme, setMode } = useTheme();

  if (!compact) {
    return (
      <div
        role="group"
        aria-label="Theme selection"
        className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-card p-1"
      >
        {OPTIONS.map(({ mode: optionMode, label, icon: Icon }) => {
          const active = mode === optionMode;
          return (
            <button
              key={optionMode}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(optionMode)}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors",
                active
                  ? "bg-brand-primary text-text-on-brand"
                  : "text-text-muted hover:text-text-primary",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <Dropdown
      align="right"
      trigger={(props) => (
        <button
          type="button"
          onClick={props.toggle}
          aria-label={`Change theme (currently ${resolvedTheme})`}
          aria-expanded={props["aria-expanded"]}
          aria-haspopup={props["aria-haspopup"]}
          className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-elevated/75 hover:text-text-primary"
        >
          {resolvedTheme === "light" ? (
            <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-0.5">
          <p className="px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-text-muted uppercase">
            Theme
          </p>
          {OPTIONS.map(({ mode: optionMode, label, icon: Icon }) => {
            const active = mode === optionMode;
            return (
              <button
                key={optionMode}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setMode(optionMode);
                  close();
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-brand-primary-soft font-medium text-text-primary"
                    : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </span>
                {active && (
                  <Check className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </Dropdown>
  );
}
