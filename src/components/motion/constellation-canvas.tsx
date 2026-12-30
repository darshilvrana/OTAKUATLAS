"use client";

import { useEffect, useRef } from "react";

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: "indigo" | "violet" | "cyan" | "mint";
}

const NODE_RGB: Record<NodePoint["color"], string> = {
  indigo: "99, 91, 255",
  violet: "168, 85, 247",
  cyan: "34, 211, 238",
  mint: "52, 211, 153",
};

/**
 * Lightweight lazy-loadable interactive constellation network overlay.
 *
 * Performance & cleanup guarantees:
 * - Zero Three.js/WebGL bundle cost; works cleanly on low-end Android WebViews.
 * - Adapts node count down on narrow viewports or low-core devices.
 * - Caps DPR at 2, pauses offscreen via IntersectionObserver and when tab hidden.
 * - Honors prefers-reduced-motion (renders nothing when reduced motion is active).
 * - Cleans up RAF, observers, and listeners on unmount.
 */
export function ConstellationCanvas({
  className,
  density = 22,
}: {
  className?: string;
  density?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isLowEnd =
      (typeof navigator.hardwareConcurrency === "number" &&
        navigator.hardwareConcurrency <= 4) ||
      window.innerWidth < 768;

    const count = isLowEnd ? Math.max(10, Math.floor(density * 0.5)) : density;
    const colors: NodePoint["color"][] = ["indigo", "violet", "cyan", "mint"];

    let width = 0;
    let height = 0;
    let rafId = 0;
    let visible = true;
    let tabVisible = document.visibilityState === "visible";

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const nodes: NodePoint[] = Array.from({ length: count }, (_, idx) => ({
      x: ((idx * 137.5) % 100) / 100 * width,
      y: ((idx * 71.3) % 100) / 100 * height,
      vx: ((idx % 2 === 0 ? 1 : -1) * (0.14 + (idx % 4) * 0.05)),
      vy: ((idx % 3 === 0 ? 1 : -1) * (0.11 + (idx % 3) * 0.04)),
      size: idx % 5 === 0 ? 2.4 : 1.6,
      color: colors[idx % colors.length] ?? "cyan",
    }));

    const linkDist = isLowEnd ? 110 : 148;

    const draw = () => {
      const isLight = document.documentElement.dataset.theme === "light";
      const alphaScale = isLight ? 0.5 : 1;

      ctx.clearRect(0, 0, width, height);

      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      }

      // Draw subtle constellation edges
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!a) continue;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          if (!b) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < linkDist) {
            const strength = (1 - dist / linkDist) * 0.22 * alphaScale;
            ctx.strokeStyle = `rgba(${NODE_RGB[a.color]}, ${strength.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${NODE_RGB[n.color]}, ${(0.65 * alphaScale).toFixed(3)})`;
        ctx.fill();
      }

      if (visible && tabVisible) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const sync = () => {
      window.cancelAnimationFrame(rafId);
      if (visible && tabVisible) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        sync();
      },
      { threshold: 0.05 },
    );

    const onVisibility = () => {
      tabVisible = document.visibilityState === "visible";
      sync();
    };

    observer.observe(canvas);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    sync();

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
    />
  );
}
