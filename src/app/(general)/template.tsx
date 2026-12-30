"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/config";

/**
 * Subtle, non-blocking route entrance transition for General App Router pages.
 * Never delays rendering, preserves browser history, and respects
 * `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">`.
 */
export default function GeneralTemplate({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.emphasized }}
    >
      {children}
    </motion.div>
  );
}
