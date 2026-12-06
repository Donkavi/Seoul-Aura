"use client";

import { useEffect, useRef } from "react";
import type { ParticleDensity, ParticleKind } from "@/lib/seasonalThemes";

/**
 * Full-screen falling particles drawn on one canvas.
 *
 * A canvas keeps this cheap: a hundred DOM snowflakes each get their own layer
 * and style recalculation, while here every frame is a few hundred drawImage
 * calls from pre-rendered sprites. The canvas ignores the pointer, so it never
 * gets in the way of clicks.
 */

interface Props {
  kind: ParticleKind;
  colors: string[];
  density: ParticleDensity;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  wobble: number;
  rotation: number;
  spin: number;
  opacity: number;
  sprite: HTMLCanvasElement;
  /** Confetti tumbles: its height is squashed by the cosine of this angle. */
  tumble: boolean;
}

// Pixels of screen per particle: smaller means more particles.
const AREA_PER_PARTICLE: Record<ParticleDensity, number> = {
  light: 24000,
  medium: 13000,
  heavy: 7500,
};
const MAX_PARTICLES: Record<ParticleDensity, number> = { light: 70, medium: 130, heavy: 220 };
const SPRITE = 64;

function makeCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = c.height = SPRITE;
  return [c, c.getContext("2d")!];
}

/** Soft round flake. The faint blue rim keeps white snow visible on the white page. */
function snowDot(color: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  const r = SPRITE / 2;
  const glow = ctx.createRadialGradient(r, r, 0, r, r, r);
  glow.addColorStop(0, color);
  glow.addColorStop(0.5, color);
  glow.addColorStop(0.68, "rgba(130,150,195,0.6)");
  glow.addColorStop(1, "rgba(140,160,200,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

/** Six-armed crystal, used for a few of the larger flakes. */
function snowCrystal(color: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  const r = SPRITE / 2;
  ctx.translate(r, r);
  ctx.lineCap = "round";
  const arms = (stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.85);
      ctx.moveTo(0, -r * 0.5);
      ctx.lineTo(-r * 0.2, -r * 0.68);
      ctx.moveTo(0, -r * 0.5);
      ctx.lineTo(r * 0.2, -r * 0.68);
      ctx.stroke();
      ctx.restore();
    }
  };
  arms("rgba(130,150,190,0.5)", 7);
  arms(color, 3.5);
  return c;
}

function heart(color: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  const s = SPRITE;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(s / 2, s * 0.86);
  ctx.bezierCurveTo(s * 0.08, s * 0.58, s * 0.02, s * 0.3, s * 0.22, s * 0.16);
  ctx.bezierCurveTo(s * 0.38, s * 0.05, s * 0.5, s * 0.18, s / 2, s * 0.28);
  ctx.bezierCurveTo(s * 0.5, s * 0.18, s * 0.62, s * 0.05, s * 0.78, s * 0.16);
  ctx.bezierCurveTo(s * 0.98, s * 0.3, s * 0.92, s * 0.58, s / 2, s * 0.86);
  ctx.fill();
  return c;
}

function confettiPiece(color: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = color;
  ctx.fillRect(SPRITE * 0.3, SPRITE * 0.1, SPRITE * 0.4, SPRITE * 0.8);
  return c;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

function createParticle(
  kind: ParticleKind,
  sprites: { primary: HTMLCanvasElement[]; extra: HTMLCanvasElement[] },
  width: number,
  height: number,
  anywhere: boolean
): Particle {
  // Depth: near particles are bigger, faster and more opaque, which gives parallax.
  const depth = Math.random();
  const base: Omit<Particle, "size" | "speed" | "sprite" | "tumble"> = {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : rand(-40, -10),
    drift: rand(-0.15, 0.15),
    phase: Math.random() * Math.PI * 2,
    wobble: rand(0.4, 1.2),
    rotation: Math.random() * Math.PI * 2,
    spin: rand(-0.02, 0.02),
    opacity: 0.55 + depth * 0.45,
  };

  if (kind === "snow") {
    const crystal = sprites.extra.length > 0 && Math.random() < 0.14;
    return {
      ...base,
      size: crystal ? 13 + depth * 13 : 5 + depth * 8,
      speed: 0.35 + depth * 1.1,
      sprite: pick(crystal ? sprites.extra : sprites.primary),
      tumble: false,
      spin: crystal ? rand(-0.01, 0.01) : 0,
    };
  }
  if (kind === "hearts") {
    return {
      ...base,
      size: 8 + depth * 10,
      speed: 0.3 + depth * 0.7,
      sprite: pick(sprites.primary),
      tumble: false,
      spin: rand(-0.008, 0.008),
      opacity: 0.45 + depth * 0.4,
    };
  }
  return {
    ...base,
    size: 7 + depth * 7,
    speed: 0.6 + depth * 1.2,
    sprite: pick(sprites.primary),
    tumble: true,
    spin: rand(-0.06, 0.06),
  };
}

export default function ParticleCanvas({ kind, colors, density }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = colors.length ? colors : ["#FFFFFF"];
    const sprites = {
      primary: palette.map(
        kind === "snow" ? snowDot : kind === "hearts" ? heart : confettiPiece
      ),
      extra: kind === "snow" ? palette.map(snowCrystal) : [],
    };

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    const targetCount = () =>
      Math.min(
        MAX_PARTICLES[density],
        Math.max(18, Math.round((width * height) / AREA_PER_PARTICLE[density]))
      );

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = targetCount();
      if (particles.length > count) particles.length = count;
      while (particles.length < count) {
        particles.push(createParticle(kind, sprites, width, height, true));
      }
    };

    resize();
    window.addEventListener("resize", resize);

    let frame = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      // dt in 60fps frames, capped so a backgrounded tab doesn't jump on return.
      const dt = Math.min((now - last) / 16.67, 3);
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.speed * dt;
        p.x += (p.drift + Math.sin(elapsed * 0.02 * p.wobble + p.phase) * 0.35) * dt;
        p.rotation += p.spin * dt;

        if (p.y - p.size > height || p.x < -40 || p.x > width + 40) {
          particles[i] = createParticle(kind, sprites, width, height, false);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        if (p.rotation) ctx.rotate(p.rotation);
        if (p.tumble) ctx.scale(1, Math.cos(elapsed * 0.08 + p.phase));
        ctx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [kind, colors, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45]"
    />
  );
}
