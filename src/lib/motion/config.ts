/**
 * Centralized OtakuAtlas Global Motion System (Phase 4)
 *
 * Single source of truth for durations, easing curves, springs, and reusable
 * Motion variants. All motion automatically adapts to `prefers-reduced-motion`
 * via `<MotionConfig reducedMotion="user">` in `AppShell`.
 */

import type { Transition, Variants } from "motion/react";

export const MOTION_DURATION = {
  micro: 0.16,
  standard: 0.28,
  large: 0.48,
  cinematic: 0.78,
} as const;

export const MOTION_EASE = {
  standard: [0.22, 1, 0.36, 1] as const,
  emphasized: [0.16, 1, 0.3, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
} as const;

export const MOTION_SPRING = {
  snappy: { type: "spring", stiffness: 420, damping: 32, mass: 0.7 } satisfies Transition,
  gentle: { type: "spring", stiffness: 260, damping: 28, mass: 0.9 } satisfies Transition,
  magnetic: { type: "spring", stiffness: 220, damping: 18, mass: 0.5 } satisfies Transition,
} as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: "some" as const,
};

export const VARIANTS = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: MOTION_DURATION.standard, ease: MOTION_EASE.standard },
    },
    exit: {
      opacity: 0,
      transition: { duration: MOTION_DURATION.micro, ease: MOTION_EASE.exit },
    },
  } satisfies Variants,

  fadeUp: {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: MOTION_DURATION.large, ease: MOTION_EASE.emphasized },
    },
    exit: {
      opacity: 0,
      y: 10,
      transition: { duration: MOTION_DURATION.micro, ease: MOTION_EASE.exit },
    },
  } satisfies Variants,

  scaleIn: {
    hidden: { opacity: 0, scale: 0.965, y: 8 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { duration: MOTION_DURATION.standard, ease: MOTION_EASE.emphasized },
    },
    exit: {
      opacity: 0,
      scale: 0.975,
      y: 6,
      transition: { duration: MOTION_DURATION.micro, ease: MOTION_EASE.exit },
    },
  } satisfies Variants,

  drawerRight: {
    hidden: { opacity: 0, x: 40 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: MOTION_DURATION.standard, ease: MOTION_EASE.emphasized },
    },
    exit: {
      opacity: 0,
      x: 32,
      transition: { duration: 0.2, ease: MOTION_EASE.exit },
    },
  } satisfies Variants,

  staggerContainer: {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.055,
        delayChildren: 0.04,
      },
    },
  } satisfies Variants,

  staggerItem: {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: MOTION_DURATION.large, ease: MOTION_EASE.emphasized },
    },
  } satisfies Variants,
} as const;
