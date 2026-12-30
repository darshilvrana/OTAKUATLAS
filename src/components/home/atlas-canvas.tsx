"use client";

import { useEffect, useRef } from "react";

interface StarParticle {
  angle: number;
  radius: number;
  yOffset: number;
  speed: number;
  size: number;
  hue: "cyan" | "indigo" | "violet" | "gold";
  alpha: number;
}

/**
 * Enhanced lightweight 2D-canvas 3D-projected cosmic portal & orbital ring overlay.
 *
 * Phase 4 upgrades:
 * - Layered orbital ellipses framing the celestial portal.
 * - Soft pulsing dimensional core halo synchronized with theme mode.
 * - Subtle constellation links connecting front-plane starlight nodes.
 * - Low-end / narrow-screen particle throttling (`hardwareConcurrency <= 4`).
 * - Full cleanup, DPR cap at 2, offscreen & hidden-tab pausing, and immediate
 *   reduced-motion opt-out. Zero WebGL/Three.js bundle overhead.
 */
export function AtlasCanvas({ className }: { className?: string }) {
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

    const colors: Record<StarParticle["hue"], string> = {
      cyan: "34, 211, 238",
      indigo: "99, 91, 255",
      violet: "168, 85, 247",
      gold: "245, 196, 81",
    };

    const isLowEnd =
      (typeof navigator.hardwareConcurrency === "number" &&
        navigator.hardwareConcurrency <= 4) ||
      window.innerWidth < 768;

    const particleCount = isLowEnd ? 22 : 46;
    const hues: StarParticle["hue"][] = ["cyan", "indigo", "violet", "gold"];
    const particles: StarParticle[] = Array.from(
      { length: particleCount },
      (_, idx) => ({
        angle: (idx / particleCount) * Math.PI * 2,
        radius: 0.22 + (idx % 7) * 0.036,
        yOffset: ((idx % 5) - 2) * 0.052,
        speed: 0.0012 + (idx % 4) * 0.00042,
        size: idx % 9 === 0 ? 2.5 : 1.3 + (idx % 3) * 0.42,
        hue: hues[idx % hues.length] ?? "cyan",
        alpha: 0.34 + (idx % 5) * 0.12,
      }),
    );

    let width = 0;
    let height = 0;
    let rafId = 0;
    let visible = true;
    let tabVisible = document.visibilityState === "visible";
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let tick = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      const isLight = document.documentElement.dataset.theme === "light";
      const alphaScale = isLight ? 0.55 : 1;

      tick += 0.012;
      ctx.clearRect(0, 0, width, height);

      smoothX += (pointerX - smoothX) * 0.05;
      smoothY += (pointerY - smoothY) * 0.05;

      const centerX = width * (width >= 768 ? 0.69 : 0.5) + smoothX * 16;
      const centerY = height * 0.5 + smoothY * 11;
      const scale = Math.min(width, height);

      // Subtle breathing portal halo
      const pulse = 1 + Math.sin(tick) * 0.055;
      const haloRadius = scale * 0.34 * pulse;
      const halo = ctx.createRadialGradient(
        centerX,
        centerY,
        haloRadius * 0.1,
        centerX,
        centerY,
        haloRadius,
      );
      halo.addColorStop(0, `rgba(${colors.cyan}, ${(0.12 * alphaScale).toFixed(3)})`);
      halo.addColorStop(0.5, `rgba(${colors.indigo}, ${(0.08 * alphaScale).toFixed(3)})`);
      halo.addColorStop(1, "rgba(11, 16, 32, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(centerX, centerY, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Layered tilted orbital rings
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-0.18 + smoothX * 0.04);
      ctx.strokeStyle = `rgba(${colors.cyan}, ${(0.22 * alphaScale).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 0.38, scale * 0.115, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(0.42 - smoothY * 0.03);
      ctx.setLineDash([6, 12]);
      ctx.strokeStyle = `rgba(${colors.violet}, ${(0.22 * alphaScale).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 0.45, scale * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Projected starlight particles & front-plane constellation chords
      const projected: Array<{ x: number; y: number; depth: number; hue: StarParticle["hue"] }> = [];

      for (const p of particles) {
        p.angle += p.speed;
        const cosA = Math.cos(p.angle);
        const sinA = Math.sin(p.angle);
        const depth = (sinA + 1) * 0.5;

        const x = centerX + cosA * scale * p.radius * 1.15;
        const y =
          centerY +
          sinA * scale * p.radius * 0.28 +
          p.yOffset * scale +
          cosA * scale * 0.06;

        const r = p.size * (0.65 + depth * 0.65);
        const a = p.alpha * (0.3 + depth * 0.7) * alphaScale;

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${colors[p.hue]}, ${a.toFixed(3)})`;
        ctx.fill();

        if (depth > 0.68 && !isLowEnd) {
          projected.push({ x, y, depth, hue: p.hue });
        }
      }

      if (!isLowEnd && projected.length > 1) {
        ctx.lineWidth = 0.8;
        for (let i = 0; i < projected.length; i++) {
          const a = projected[i];
          const b = projected[i + 1];
          if (!a || !b) continue;
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < scale * 0.22) {
            const lineAlpha = (1 - dist / (scale * 0.22)) * 0.18 * alphaScale;
            ctx.strokeStyle = `rgba(${colors[a.hue]}, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      if (visible && tabVisible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const syncLoop = () => {
      window.cancelAnimationFrame(rafId);
      if (visible && tabVisible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = (event.clientX - rect.left) / rect.width - 0.5;
      pointerY = (event.clientY - rect.top) / rect.height - 0.5;
    };

    const onVisibility = () => {
      tabVisible = document.visibilityState === "visible";
      syncLoop();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        syncLoop();
      },
      { threshold: 0.05 },
    );

    resize();
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    syncLoop();

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
