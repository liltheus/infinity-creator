// Fundo de constelação interativo inspirado no <canvas id="particles"> do Infinite Craft.
// 75 partículas no desktop / 35 no mobile, conexões entre vizinhas e linhas até o item ativo.
// Created by Mlos
import { useEffect, useRef, type MutableRefObject } from "react";
import type { CameraState } from "../game";

interface ParticlesCanvasProps {
  theme: string;
  cameraRef: MutableRefObject<CameraState>;
  activeScreenPosRef: MutableRefObject<{ x: number; y: number } | null>;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const WORLD_SPAN = 2200;

function themeParticleRgb(theme: string): string {
  switch (theme) {
    case "claro":
      return "28, 28, 34";
    case "roxo":
      return "196, 181, 253";
    case "alquimia":
      return "187, 247, 208";
    default:
      return "255, 205, 195";
  }
}

function themeAccentRgb(theme: string): string {
  switch (theme) {
    case "claro":
      return "225, 6, 0";
    case "roxo":
      return "56, 189, 248";
    case "alquimia":
      return "212, 175, 55";
    default:
      return "255, 209, 102";
  }
}

export function ParticlesCanvas({
  theme,
  cameraRef,
  activeScreenPosRef,
}: ParticlesCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    const initParticles = (count: number) => {
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * WORLD_SPAN,
        y: Math.random() * WORLD_SPAN,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: 1.1 + Math.random() * 1.4,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      const targetCount = window.innerWidth <= 800 ? 35 : 75;
      if (particles.length !== targetCount) {
        initParticles(targetCount);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastDraw = 0;
    let focusAlpha = 0;

    const wrap = (val: number, span: number) => ((val % span) + span) % span;

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      if (ts - lastDraw < 33) return; // ~30 fps suave e econômico no celular
      lastDraw = ts;

      const cam = cameraRef.current;
      const zoom = cam.zoom || 1;
      const rgb = themeParticleRgb(themeRef.current);
      const accentRgb = themeAccentRgb(themeRef.current);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const pad = 40;
      const spanX = width + pad * 2;
      const spanY = height + pad * 2;
      const linkDist = 82 * zoom;
      const linkDistSq = linkDist * linkDist;
      const activeDist = 135 * zoom;
      const activeDistSq = activeDist * activeDist;

      const sxArr = new Float32Array(particles.length);
      const syArr = new Float32Array(particles.length);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        if (!reducedMotion) {
          p.x = wrap(p.x + p.vx, WORLD_SPAN);
          p.y = wrap(p.y + p.vy, WORLD_SPAN);
        }
        const sx = wrap(p.x * zoom + cam.x * 0.45, spanX) - pad;
        const sy = wrap(p.y * zoom + cam.y * 0.45, spanY) - pad;
        sxArr[i] = sx;
        syArr[i] = sy;
      }

      // Linhas entre partículas próximas
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const x1 = sxArr[i]!;
        const y1 = syArr[i]!;
        for (let j = i + 1; j < particles.length; j++) {
          const dx = x1 - sxArr[j]!;
          const dy = y1 - syArr[j]!;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDistSq) {
            const alpha = 0.2 * (1 - Math.sqrt(d2) / linkDist);
            ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(sxArr[j]!, syArr[j]!);
            ctx.stroke();
          }
        }
      }

      // Linhas conectando partículas ao item sendo arrastado/selecionado
      const activePos = activeScreenPosRef.current;
      if (activePos) {
        focusAlpha = Math.min(1, focusAlpha + 0.16);
      } else {
        focusAlpha = Math.max(0, focusAlpha - 0.12);
      }

      if (activePos && focusAlpha > 0.01) {
        const rect = canvas.getBoundingClientRect();
        const ax = activePos.x - rect.left;
        const ay = activePos.y - rect.top;
        ctx.lineWidth = 1.25;
        for (let i = 0; i < particles.length; i++) {
          const dx = sxArr[i]! - ax;
          const dy = syArr[i]! - ay;
          const d2 = dx * dx + dy * dy;
          if (d2 < activeDistSq) {
            const alpha = 0.42 * focusAlpha * (1 - Math.sqrt(d2) / activeDist);
            ctx.strokeStyle = `rgba(${accentRgb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(sxArr[i]!, syArr[i]!);
            ctx.stroke();
          }
        }
      }

      // Desenha os pontos das partículas
      ctx.fillStyle = `rgba(${rgb}, 0.42)`;
      for (let i = 0; i < particles.length; i++) {
        ctx.beginPath();
        ctx.arc(sxArr[i]!, syArr[i]!, particles[i]!.r * Math.min(1.25, zoom), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [cameraRef, activeScreenPosRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
