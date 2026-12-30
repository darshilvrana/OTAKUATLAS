import type { PillarAccent } from "@/lib/data/home";

/**
 * Centralized token-based accent styling for homepage components.
 * Zero hardcoded hex values — maps strictly to Phase 1 semantic tokens.
 */
export const ACCENT_STYLES: Record<
  PillarAccent,
  {
    text: string;
    softBg: string;
    borderHover: string;
    glowHover: string;
    ring: string;
    dot: string;
  }
> = {
  indigo: {
    text: "text-brand-primary",
    softBg: "bg-brand-primary-soft",
    borderHover: "hover:border-brand-primary/65",
    glowHover: "hover:shadow-glow-indigo",
    ring: "border-brand-primary/30",
    dot: "bg-brand-primary",
  },
  violet: {
    text: "text-brand-secondary",
    softBg: "bg-brand-secondary-soft",
    borderHover: "hover:border-brand-secondary/65",
    glowHover: "hover:shadow-glow-violet",
    ring: "border-brand-secondary/30",
    dot: "bg-brand-secondary",
  },
  cyan: {
    text: "text-accent-cyan",
    softBg: "bg-accent-cyan-soft",
    borderHover: "hover:border-accent-cyan/65",
    glowHover: "hover:shadow-glow-cyan",
    ring: "border-accent-cyan/30",
    dot: "bg-accent-cyan",
  },
  mint: {
    text: "text-accent-mint",
    softBg: "bg-accent-mint-soft",
    borderHover: "hover:border-accent-mint/65",
    glowHover: "hover:shadow-card",
    ring: "border-accent-mint/30",
    dot: "bg-accent-mint",
  },
  gold: {
    text: "text-accent-gold",
    softBg: "bg-accent-gold-soft",
    borderHover: "hover:border-accent-gold/65",
    glowHover: "hover:shadow-card",
    ring: "border-accent-gold/30",
    dot: "bg-accent-gold",
  },
};
