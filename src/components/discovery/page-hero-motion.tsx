"use client";

import dynamic from "next/dynamic";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/config";

// Lazy-load constellation overlay only on pages that request ambient canvas
const LazyConstellation = dynamic(
  () =>
    import("@/components/motion/constellation-canvas").then(
      (mod) => mod.ConstellationCanvas,
    ),
  { ssr: false },
);

export function PageHeroAmbient({
  density = 20,
}: {
  density?: number;
}) {
  return (
    <LazyConstellation
      density={density}
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-75 light:opacity-45"
    />
  );
}

export function PageHeroContent({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION_DURATION.large, ease: MOTION_EASE.emphasized }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
