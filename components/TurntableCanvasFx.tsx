"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { type EffectStyleId } from "../lib/preferences";

export type TurntableFxHandle = {
  emitPointerSpark: (intensity: number) => void;
  updateSpinTelemetry: (angleDeg: number, speedRatio: number, progress: number) => void;
  stopSpinTelemetry: () => void;
  triggerWinCelebration: (style: EffectStyleId) => void;
  clearAll: () => void;
};

type ParticleKind = "ribbon" | "diamond" | "spark" | "bokeh" | "ember" | "star";

type Particle = {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  color: string;
  alpha: number;
  age: number;
  life: number;
  gravity: number;
  drag: number;
  rot: number;
  vRot: number;
  tiltPhase: number;
  tiltSpeed: number;
  swayAmp: number;
  swayFreq: number;
  trail: Array<{ x: number; y: number }>;
};

type Shockwave = {
  x: number;
  y: number;
  startR: number;
  endR: number;
  age: number;
  life: number;
  color: string;
  lineWidth: number;
};

type LightBurst = {
  x: number;
  y: number;
  age: number;
  life: number;
  rayCount: number;
  maxRadius: number;
  color: string;
  rotationOffset: number;
};

type SpinState = {
  active: boolean;
  angleDeg: number;
  speedRatio: number;
  progress: number;
  fade: number;
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readPaletteColors(el: HTMLElement): {
  accent: string;
  accentBright: string;
  accentSolid: string;
  gold: string;
  burstColors: string[];
} {
  const cs = getComputedStyle(el);
  const accent = cs.getPropertyValue("--accent").trim() || "#3740d7";
  const accentBright = cs.getPropertyValue("--accent-bright").trim() || "#4e58eb";
  const accentSolid = cs.getPropertyValue("--accent-solid").trim() || "#3740d7";
  const seal = cs.getPropertyValue("--seal").trim() || "#843136";
  const gold = "#f5b82e";
  const burstColors = [
    accent,
    accentBright,
    seal,
    gold,
    "#ff6b9d",
    "#2ec4b6",
    "#ffd166",
    "#ffffff",
  ];
  return { accent, accentBright, accentSolid, gold, burstColors };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const TurntableCanvasFx = forwardRef<TurntableFxHandle, { effectStyle: EffectStyleId }>(
  function TurntableCanvasFx({ effectStyle }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const styleRef = useRef<EffectStyleId>(effectStyle);
    styleRef.current = effectStyle;

    const particlesRef = useRef<Particle[]>([]);
    const shockwavesRef = useRef<Shockwave[]>([]);
    const burstsRef = useRef<LightBurst[]>([]);
    const timersRef = useRef<number[]>([]);
    const rafRef = useRef<number | null>(null);
    const lastFrameRef = useRef<number>(0);
    const spinRef = useRef<SpinState>({
      active: false,
      angleDeg: 0,
      speedRatio: 0,
      progress: 0,
      fade: 0,
    });
    const moteAccumulatorRef = useRef(0);

    const clearScheduledTimers = () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };

    const getGeometry = () => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      // Canvas covers 132% of wheel-wrap (inset: -16%), so wheel diameter = width / 1.32
      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;
      const wheelDiameter = w / 1.32;
      const rimRadius = wheelDiameter * 0.445;
      const pointerX = cx;
      const pointerY = cy - wheelDiameter * 0.445;
      return { canvas, dpr, w, h, cx, cy, rimRadius, pointerX, pointerY };
    };

    const ensureLoop = () => {
      if (rafRef.current !== null) return;
      lastFrameRef.current = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameRef.current) / 1000));
        lastFrameRef.current = now;

        const geo = getGeometry();
        if (!geo) {
          rafRef.current = null;
          return;
        }

        const { canvas, dpr, w, h, cx, cy, rimRadius, pointerX, pointerY } = geo;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          rafRef.current = null;
          return;
        }

        const palette = readPaletteColors(canvas);
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        // 1. Update & draw spinning telemetry effects
        const spin = spinRef.current;
        if (spin.active) {
          spin.fade = Math.min(1, spin.fade + dt * 5);
        } else if (spin.fade > 0) {
          spin.fade = Math.max(0, spin.fade - dt * 3.4);
        }

        const currentStyle = styleRef.current;
        if (spin.fade > 0.01 && currentStyle !== "minimal") {
          const rad = ((spin.angleDeg - 90) * Math.PI) / 180;
          const energy = Math.max(0.15, spin.speedRatio);

          // Twin smooth orbital kinetic comet ribbons hugging the clean bezel
          const arcSpan = (0.55 + energy * 1.25) * (currentStyle === "aurora" ? 1.4 : 1);
          const orbitR = rimRadius * 1.022;
          for (let k = 0; k < 2; k++) {
            const headAngle = rad + k * Math.PI;
            const segments = 16;
            for (let s = 0; s < segments; s++) {
              const t0 = s / segments;
              const t1 = (s + 1) / segments;
              const a0 = headAngle - t0 * arcSpan;
              const a1 = headAngle - t1 * arcSpan;
              ctx.beginPath();
              ctx.arc(cx, cy, orbitR, a1, a0);
              ctx.strokeStyle =
                k === 0
                  ? currentStyle === "aurora"
                    ? "#2ec4b6"
                    : palette.accentBright
                  : currentStyle === "firework"
                  ? palette.gold
                  : palette.accent;
              ctx.lineWidth = (1 - t0) * (4.2 + energy * 2.8);
              ctx.lineCap = "round";
              ctx.globalAlpha = (1 - t0) * 0.72 * energy * spin.fade;
              ctx.stroke();
            }
          }

          // Final-stretch anticipation spotlight cone at 12 o'clock pointer
          if (spin.progress > 0.55) {
            const tension = (spin.progress - 0.55) / 0.45;
            const grad = ctx.createRadialGradient(
              pointerX,
              pointerY + 6,
              2,
              pointerX,
              pointerY + 12,
              rimRadius * 0.52
            );
            grad.addColorStop(0, palette.gold);
            grad.addColorStop(0.45, palette.accentBright);
            grad.addColorStop(1, "transparent");
            ctx.globalAlpha = tension * 0.32 * spin.fade;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pointerX, pointerY + 12, rimRadius * 0.52, 0, Math.PI * 2);
            ctx.fill();
          }

          // Tangential rim sparks spun off while moving briskly
          if (spin.active && spin.speedRatio > 0.3) {
            moteAccumulatorRef.current += dt * (currentStyle === "aurora" ? 26 : 18) * spin.speedRatio;
            while (moteAccumulatorRef.current >= 1) {
              moteAccumulatorRef.current -= 1;
              const spawnAngle = rad + (Math.random() > 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.4;
              const sx = cx + Math.cos(spawnAngle) * (rimRadius * 1.03);
              const sy = cy + Math.sin(spawnAngle) * (rimRadius * 1.03);
              const tangentAngle = spawnAngle + Math.PI / 2;
              const speed = 35 + Math.random() * 65 * spin.speedRatio;
              particlesRef.current.push({
                kind: currentStyle === "aurora" ? "bokeh" : "spark",
                x: sx,
                y: sy,
                vx: Math.cos(tangentAngle) * speed + Math.cos(spawnAngle) * (15 + Math.random() * 25),
                vy: Math.sin(tangentAngle) * speed + Math.sin(spawnAngle) * (15 + Math.random() * 25),
                size: currentStyle === "aurora" ? 3.5 + Math.random() * 3.5 : 2 + Math.random() * 2.5,
                aspect: 1,
                color:
                  palette.burstColors[Math.floor(Math.random() * palette.burstColors.length)],
                alpha: 0.9,
                age: 0,
                life: 0.42 + Math.random() * 0.28,
                gravity: 22,
                drag: 0.95,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 6,
                tiltPhase: 0,
                tiltSpeed: 0,
                swayAmp: 0,
                swayFreq: 0,
                trail: [],
              });
            }
          }
        }

        // 2. Draw radial light bursts (god rays)
        const nextBursts: LightBurst[] = [];
        for (const b of burstsRef.current) {
          b.age += dt;
          if (b.age >= b.life) continue;
          nextBursts.push(b);
          const p = b.age / b.life;
          const alpha = p < 0.2 ? (p / 0.2) * 0.42 : (1 - (p - 0.2) / 0.8) * 0.42;
          const r = b.maxRadius * (0.45 + 0.55 * (1 - Math.pow(1 - p, 3)));
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rotationOffset + p * 0.28);
          for (let i = 0; i < b.rayCount; i++) {
            const angle = (i / b.rayCount) * Math.PI * 2;
            const spread = Math.PI / (b.rayCount * 2.4);
            const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, r);
            grad.addColorStop(0, b.color);
            grad.addColorStop(1, "transparent");
            ctx.fillStyle = grad;
            ctx.globalAlpha = alpha * (i % 2 === 0 ? 1 : 0.6);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, r, angle - spread, angle + spread);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
        burstsRef.current = nextBursts;

        // 3. Draw expanding shockwave rings
        const nextWaves: Shockwave[] = [];
        for (const sw of shockwavesRef.current) {
          sw.age += dt;
          if (sw.age < 0) {
            nextWaves.push(sw);
            continue;
          }
          if (sw.age >= sw.life) continue;
          nextWaves.push(sw);
          const p = sw.age / sw.life;
          const eased = 1 - Math.pow(1 - p, 3);
          const r = sw.startR + (sw.endR - sw.startR) * eased;
          ctx.save();
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = Math.max(0.8, sw.lineWidth * (1 - eased * 0.72));
          ctx.globalAlpha = (1 - p) * 0.82;
          ctx.stroke();
          ctx.restore();
        }
        shockwavesRef.current = nextWaves;

        // 4. Update & draw physics particles
        const nextParticles: Particle[] = [];
        for (const pt of particlesRef.current) {
          pt.age += dt;
          if (pt.age >= pt.life) continue;
          nextParticles.push(pt);

          if (pt.kind === "ember") {
            pt.trail.push({ x: pt.x, y: pt.y });
            if (pt.trail.length > 7) pt.trail.shift();
          }

          const dragStep = Math.pow(pt.drag, dt * 60);
          pt.vx *= dragStep;
          pt.vy = pt.vy * dragStep + pt.gravity * dt;
          pt.x += pt.vx * dt + (pt.swayAmp ? Math.sin(pt.age * pt.swayFreq) * pt.swayAmp * dt : 0);
          pt.y += pt.vy * dt;
          pt.rot += pt.vRot * dt;
          pt.tiltPhase += pt.tiltSpeed * dt;

          const p = pt.age / pt.life;
          const fadeOut = p < 0.12 ? p / 0.12 : p > 0.68 ? 1 - (p - 0.68) / 0.32 : 1;
          const opacity = Math.max(0, Math.min(1, pt.alpha * fadeOut));

          ctx.save();
          ctx.globalAlpha = opacity;
          ctx.fillStyle = pt.color;
          ctx.strokeStyle = pt.color;

          if (pt.kind === "ribbon") {
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.rot);
            const scaleY = 0.25 + 0.75 * Math.abs(Math.cos(pt.tiltPhase));
            ctx.scale(1, scaleY);
            const rw = pt.size * pt.aspect;
            const rh = pt.size;
            ctx.beginPath();
            ctx.roundRect(-rw / 2, -rh / 2, rw, rh, 2);
            ctx.fill();
          } else if (pt.kind === "diamond") {
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.rot);
            const s = pt.size * (0.4 + 0.6 * Math.abs(Math.cos(pt.tiltPhase)));
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.72, 0);
            ctx.lineTo(0, s);
            ctx.lineTo(-s * 0.72, 0);
            ctx.closePath();
            ctx.fill();
          } else if (pt.kind === "star") {
            drawFourPointStar(ctx, pt.x, pt.y, pt.size, pt.rot);
          } else if (pt.kind === "bokeh") {
            const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 1.6);
            grad.addColorStop(0, "#ffffff");
            grad.addColorStop(0.35, pt.color);
            grad.addColorStop(1, "transparent");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size * 1.6, 0, Math.PI * 2);
            ctx.fill();
          } else if (pt.kind === "ember") {
            if (pt.trail.length > 1) {
              for (let i = 1; i < pt.trail.length; i++) {
                const prev = pt.trail[i - 1];
                const curr = pt.trail[i];
                const frac = i / pt.trail.length;
                ctx.beginPath();
                ctx.moveTo(prev.x, prev.y);
                ctx.lineTo(curr.x, curr.y);
                ctx.lineWidth = pt.size * frac * 0.9;
                ctx.lineCap = "round";
                ctx.globalAlpha = opacity * frac * 0.72;
                ctx.stroke();
              }
            }
            ctx.globalAlpha = opacity;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size * 0.75, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        particlesRef.current = nextParticles;
        ctx.restore();

        const hasWork =
          spin.active ||
          spin.fade > 0.01 ||
          particlesRef.current.length > 0 ||
          shockwavesRef.current.length > 0 ||
          burstsRef.current.length > 0;

        if (hasWork) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    useImperativeHandle(ref, () => ({
      emitPointerSpark(intensity: number) {
        if (prefersReducedMotion() || styleRef.current === "minimal") return;
        const geo = getGeometry();
        if (!geo) return;
        const palette = readPaletteColors(geo.canvas);
        const count = Math.max(3, Math.min(7, Math.round(3 + intensity * 4)));
        for (let i = 0; i < count; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
          const speed = 55 + Math.random() * 110 * Math.max(0.4, intensity);
          particlesRef.current.push({
            kind: i % 2 === 0 ? "star" : "spark",
            x: geo.pointerX + (Math.random() - 0.5) * 8,
            y: geo.pointerY + 6,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: i % 2 === 0 ? 4 + Math.random() * 2.5 : 2 + Math.random() * 1.6,
            aspect: 1,
            color: i % 3 === 0 ? palette.gold : palette.accentBright,
            alpha: 0.95,
            age: 0,
            life: 0.34 + Math.random() * 0.24,
            gravity: 160,
            drag: 0.92,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 9,
            tiltPhase: 0,
            tiltSpeed: 0,
            swayAmp: 0,
            swayFreq: 0,
            trail: [],
          });
        }
        ensureLoop();
      },

      updateSpinTelemetry(angleDeg: number, speedRatio: number, progress: number) {
        if (prefersReducedMotion()) return;
        spinRef.current.active = true;
        spinRef.current.angleDeg = angleDeg;
        spinRef.current.speedRatio = Math.max(0, Math.min(1, speedRatio));
        spinRef.current.progress = Math.max(0, Math.min(1, progress));
        ensureLoop();
      },

      stopSpinTelemetry() {
        spinRef.current.active = false;
      },

      triggerWinCelebration(style: EffectStyleId) {
        if (prefersReducedMotion()) return;
        const geo = getGeometry();
        if (!geo) return;
        clearScheduledTimers();
        const palette = readPaletteColors(geo.canvas);
        const { cx, cy, rimRadius, pointerX, pointerY } = geo;

        if (style === "minimal") {
          shockwavesRef.current.push({
            x: cx,
            y: cy,
            startR: rimRadius * 0.95,
            endR: rimRadius * 1.24,
            age: 0,
            life: 0.85,
            color: palette.accent,
            lineWidth: 2.5,
          });
          ensureLoop();
          return;
        }

        if (style === "celebration") {
          // Radial god-ray burst + twin shockwaves
          burstsRef.current.push({
            x: cx,
            y: cy,
            age: 0,
            life: 1.15,
            rayCount: 14,
            maxRadius: rimRadius * 1.38,
            color: palette.accentBright,
            rotationOffset: 0,
          });
          shockwavesRef.current.push(
            {
              x: cx,
              y: cy,
              startR: rimRadius * 0.92,
              endR: rimRadius * 1.38,
              age: 0,
              life: 0.88,
              color: palette.accent,
              lineWidth: 5,
            },
            {
              x: cx,
              y: cy,
              startR: rimRadius * 0.96,
              endR: rimRadius * 1.5,
              age: -0.1,
              life: 1.05,
              color: palette.gold,
              lineWidth: 3,
            }
          );

          // Wave 1: 74 high-energy 3D tumbling ribbons, diamonds & stars
          const spawnWave = (originX: number, originY: number, count: number, power: number) => {
            for (let i = 0; i < count; i++) {
              const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
              const speed = (150 + Math.random() * 270) * power;
              const roll = Math.random();
              const kind: ParticleKind =
                roll < 0.56 ? "ribbon" : roll < 0.8 ? "diamond" : "star";
              particlesRef.current.push({
                kind,
                x: originX + (Math.random() - 0.5) * 24,
                y: originY + (Math.random() - 0.5) * 24,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 75 * power,
                size: kind === "ribbon" ? 6.5 + Math.random() * 3.5 : 5.5 + Math.random() * 4,
                aspect: 1.85 + Math.random() * 0.9,
                color:
                  palette.burstColors[Math.floor(Math.random() * palette.burstColors.length)],
                alpha: 1,
                age: 0,
                life: 1.45 + Math.random() * 0.75,
                gravity: 215,
                drag: 0.955,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 11,
                tiltPhase: Math.random() * Math.PI * 2,
                tiltSpeed: 7 + Math.random() * 8,
                swayAmp: 22 + Math.random() * 26,
                swayFreq: 3.5 + Math.random() * 3,
                trail: [],
              });
            }
          };

          spawnWave(cx, cy, 74, 1);

          // Wave 2: Pointer crown fountain burst
          const t2 = window.setTimeout(() => {
            spawnWave(pointerX, pointerY + 12, 36, 0.82);
            ensureLoop();
          }, 260);
          timersRef.current.push(t2);
          ensureLoop();
          return;
        }

        if (style === "aurora") {
          burstsRef.current.push({
            x: cx,
            y: cy,
            age: 0,
            life: 1.65,
            rayCount: 10,
            maxRadius: rimRadius * 1.44,
            color: "#2ec4b6",
            rotationOffset: 0.3,
          });
          shockwavesRef.current.push(
            {
              x: cx,
              y: cy,
              startR: rimRadius * 0.88,
              endR: rimRadius * 1.42,
              age: 0,
              life: 1.25,
              color: palette.accentBright,
              lineWidth: 4,
            },
            {
              x: cx,
              y: cy,
              startR: rimRadius * 0.72,
              endR: rimRadius * 1.32,
              age: -0.14,
              life: 1.35,
              color: "#2ec4b6",
              lineWidth: 2.5,
            }
          );

          const auroraColors = [palette.accentBright, "#2ec4b6", "#74c0fc", "#f5b82e", "#ffffff"];
          for (let i = 0; i < 68; i++) {
            const angle = (i / 68) * Math.PI * 2;
            const ringDist = rimRadius * (0.35 + Math.random() * 0.72);
            const isStar = i % 3 === 0;
            particlesRef.current.push({
              kind: isStar ? "star" : "bokeh",
              x: cx + Math.cos(angle) * ringDist,
              y: cy + Math.sin(angle) * ringDist,
              vx: Math.cos(angle) * (45 + Math.random() * 85),
              vy: Math.sin(angle) * (35 + Math.random() * 65) - (55 + Math.random() * 90),
              size: isStar ? 5 + Math.random() * 4.5 : 6 + Math.random() * 8,
              aspect: 1,
              color: auroraColors[i % auroraColors.length],
              alpha: 0.92,
              age: 0,
              life: 1.5 + Math.random() * 0.9,
              gravity: -28,
              drag: 0.972,
              rot: Math.random() * Math.PI,
              vRot: (Math.random() - 0.5) * 4,
              tiltPhase: 0,
              tiltSpeed: 0,
              swayAmp: 34 + Math.random() * 24,
              swayFreq: 2.4 + Math.random() * 2.2,
              trail: [],
            });
          }
          ensureLoop();
          return;
        }

        if (style === "firework") {
          const spawnShell = (bx: number, by: number, tint: string, secondary: string) => {
            shockwavesRef.current.push({
              x: bx,
              y: by,
              startR: 6,
              endR: rimRadius * 0.62,
              age: 0,
              life: 0.62,
              color: tint,
              lineWidth: 3.2,
            });
            for (let i = 0; i < 36; i++) {
              const angle = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
              const ringLayer = i % 2 === 0 ? 1 : 0.58;
              const speed = (165 + Math.random() * 140) * ringLayer;
              particlesRef.current.push({
                kind: "ember",
                x: bx,
                y: by,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2.8 + Math.random() * 2.4,
                aspect: 1,
                color: i % 3 === 0 ? "#ffffff" : i % 2 === 0 ? tint : secondary,
                alpha: 1,
                age: 0,
                life: 1.05 + Math.random() * 0.45,
                gravity: 195,
                drag: 0.942,
                rot: 0,
                vRot: 0,
                tiltPhase: 0,
                tiltSpeed: 0,
                swayAmp: 0,
                swayFreq: 0,
                trail: [{ x: bx, y: by }],
              });
            }
          };

          burstsRef.current.push({
            x: cx,
            y: cy,
            age: 0,
            life: 0.95,
            rayCount: 16,
            maxRadius: rimRadius * 1.35,
            color: palette.gold,
            rotationOffset: 0,
          });
          spawnShell(pointerX, pointerY + 14, palette.gold, palette.accentBright);

          timersRef.current.push(
            window.setTimeout(() => {
              spawnShell(cx - rimRadius * 0.72, cy - rimRadius * 0.45, palette.accentBright, "#ff6b9d");
              ensureLoop();
            }, 220),
            window.setTimeout(() => {
              spawnShell(cx + rimRadius * 0.74, cy - rimRadius * 0.38, "#2ec4b6", palette.gold);
              ensureLoop();
            }, 430),
            window.setTimeout(() => {
              spawnShell(cx, cy - rimRadius * 0.08, palette.accent, "#ffffff");
              ensureLoop();
            }, 660)
          );
          ensureLoop();
        }
      },

      clearAll() {
        clearScheduledTimers();
        spinRef.current = { active: false, angleDeg: 0, speedRatio: 0, progress: 0, fade: 0 };
        particlesRef.current = [];
        shockwavesRef.current = [];
        burstsRef.current = [];
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext("2d");
          ctx?.clearRect(0, 0, canvas.width, canvas.height);
        }
      },
    }));

    useEffect(() => {
      return () => {
        clearScheduledTimers();
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, []);

    return <canvas ref={canvasRef} className="wheel-fx-canvas" aria-hidden="true" />;
  }
);
