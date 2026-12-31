"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { type Option, type Wheel, getSafeOptionUrl, randomIndex } from "../lib/data";
import {
  type EffectStyleId,
  type ThemeEditionId,
  getThemeEditionPreset,
} from "../lib/preferences";
import { playSpinStartSound, playTickSound, playWinChime } from "../lib/turntable-audio";
import {
  MAX_RENDERED_SLICES,
  computeSpinPlan,
  getSpinTurnsForDuration,
} from "../lib/wheel-domain";
import { CopyLinkButton } from "./CopyLinkButton";
import { TurntableCanvasFx, type TurntableFxHandle } from "./TurntableCanvasFx";

const SLICE_COLORS = [
  "var(--slice-1)",
  "var(--slice-2)",
  "var(--slice-3)",
  "var(--slice-4)",
  "var(--slice-5)",
  "var(--slice-6)",
];

const DISC_SIZE = 560;
const DISC_CENTER = 280;
const SLICE_RADIUS = 278;

function roundCoord(value: number): string {
  return value.toFixed(3);
}

function readComputedRotationDegrees(element: HTMLElement): number {
  const transform = getComputedStyle(element).transform;
  if (!transform || transform === "none") return 0;
  try {
    const matrix = new DOMMatrixReadOnly(transform);
    const deg = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
    return ((deg % 360) + 360) % 360;
  } catch {
    return 0;
  }
}

export type TurntableStageProps = {
  wheel: Wheel | undefined;
  enabled: Option[];
  durationSeconds: number;
  themeEdition: ThemeEditionId;
  effectStyle: EffectStyleId;
  soundEnabled: boolean;
  fxPreviewNonce: number;
  spinning: boolean;
  result: string;
  resultId: string;
  shortcutBlocked: boolean;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onSpinStart: () => void;
  onSpinFinish: (winner: Option) => void;
  onSpinEnd: () => void;
};

export function TurntableStage({
  wheel,
  enabled,
  durationSeconds,
  themeEdition,
  effectStyle,
  soundEnabled,
  fxPreviewNonce,
  spinning,
  result,
  resultId,
  shortcutBlocked,
  sidebarCollapsed,
  onToggleSidebar,
  onSpinStart,
  onSpinFinish,
  onSpinEnd,
}: TurntableStageProps) {
  const uid = useId().replace(/:/g, "");
  const clipId = `disc-clip-${uid}`;
  const sheenId = `wheel-sheen-${uid}`;
  const pointerGradId = `pointer-grad-${uid}`;

  const discRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<SVGSVGElement>(null);
  const fxRef = useRef<TurntableFxHandle>(null);
  const animationRef = useRef<Animation | null>(null);
  const pointerAnimRef = useRef<Animation | null>(null);
  const tickRafRef = useRef<number | null>(null);
  const angleRef = useRef(0);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const effectStyleRef = useRef(effectStyle);
  effectStyleRef.current = effectStyle;
  const spinProfile = getThemeEditionPreset(themeEdition).spinProfile;
  const spinProfileRef = useRef(spinProfile);
  spinProfileRef.current = spinProfile;

  const [winnerSector, setWinnerSector] = useState<number | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [liveTicker, setLiveTicker] = useState("");

  const stopTickLoop = useCallback(() => {
    if (tickRafRef.current !== null) {
      cancelAnimationFrame(tickRafRef.current);
      tickRafRef.current = null;
    }
    pointerAnimRef.current?.cancel();
    pointerAnimRef.current = null;
    fxRef.current?.stopSpinTelemetry();
  }, []);

  // Reset disc position and effects cleanly when switching or deleting wheels
  useEffect(() => {
    stopTickLoop();
    animationRef.current?.cancel();
    animationRef.current = null;
    angleRef.current = 0;
    setWinnerSector(null);
    setLiveTicker("");
    fxRef.current?.clearAll();
    if (discRef.current) {
      discRef.current.style.transform = "rotate(0deg)";
    }
  }, [stopTickLoop, wheel?.id]);

  // Clear highlight when result is cleared by edits or disabling
  useEffect(() => {
    if (!result) {
      setWinnerSector(null);
    }
  }, [result]);

  // Trigger a live visual FX preview whenever user clicks "試放特效" in Settings
  const lastPreviewNonceRef = useRef(fxPreviewNonce);
  useEffect(() => {
    if (fxPreviewNonce === lastPreviewNonceRef.current) return;
    lastPreviewNonceRef.current = fxPreviewNonce;
    setCelebrationKey((k) => k + 1);
    fxRef.current?.triggerWinCelebration(effectStyleRef.current);
    if (soundEnabledRef.current) {
      playWinChime(effectStyleRef.current);
    }
  }, [fxPreviewNonce]);

  // Cancel all animations & timers on unmount
  useEffect(() => {
    return () => {
      stopTickLoop();
      animationRef.current?.cancel();
      fxRef.current?.clearAll();
    };
  }, [stopTickLoop]);

  const startSpinTelemetry = useCallback(
    (sliceCount: number, optionsSnapshot: Option[], totalDurationMs: number) => {
      stopTickLoop();
      if (sliceCount < 1) return;

      const sectorDeg = 360 / sliceCount;
      const startedAt = performance.now();
      let lastTime = startedAt;
      let lastDeg = angleRef.current % 360;
      let lastSector = -1;
      let lastTickAt = 0;

      const triggerFlick = (speedRatio: number) => {
        const pointer = pointerRef.current;
        if (!pointer) return;
        const profile = spinProfileRef.current;
        const kickDeg = -(profile.pointerKickBase + speedRatio * profile.pointerKickRange);
        pointerAnimRef.current?.cancel();
        pointerAnimRef.current = pointer.animate(
          [
            { transform: "rotate(0deg)" },
            { transform: `rotate(${kickDeg.toFixed(1)}deg)`, offset: 0.3 },
            { transform: "rotate(4deg)", offset: 0.72 },
            { transform: "rotate(0deg)" },
          ],
          {
            duration: profile.pointerDurationMs,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          }
        );
      };

      const step = (now: number) => {
        const disc = discRef.current;
        if (!disc) return;
        const dt = Math.max(0.008, (now - lastTime) / 1000);
        lastTime = now;

        const deg = readComputedRotationDegrees(disc);
        let delta = deg - lastDeg;
        if (delta < -180) delta += 360;
        if (delta > 180) delta -= 360;
        lastDeg = deg;

        const degPerSec = Math.abs(delta) / dt;
        const speedRatio = Math.max(0, Math.min(1, degPerSec / 640));
        const progress = Math.max(0, Math.min(1, (now - startedAt) / Math.max(1, totalDurationMs)));

        fxRef.current?.updateSpinTelemetry(deg, speedRatio, progress);

        const pointerAngle = (360 - deg) % 360;
        const currentSector = Math.floor(pointerAngle / sectorDeg) % sliceCount;

        if (currentSector !== lastSector) {
          if (optionsSnapshot.length <= MAX_RENDERED_SLICES && optionsSnapshot[currentSector]) {
            setLiveTicker(optionsSnapshot[currentSector].name);
          } else if (optionsSnapshot.length > 0) {
            const mappedIdx = Math.min(
              optionsSnapshot.length - 1,
              Math.floor((currentSector / sliceCount) * optionsSnapshot.length)
            );
            setLiveTicker(optionsSnapshot[mappedIdx].name);
          }

          if (sliceCount >= 2 && lastSector !== -1 && now - lastTickAt >= 48) {
            lastTickAt = now;
            triggerFlick(speedRatio);
            fxRef.current?.emitPointerSpark(speedRatio);
            if (soundEnabledRef.current) {
              playTickSound(speedRatio);
            }
          }
        }
        lastSector = currentSector;
        tickRafRef.current = requestAnimationFrame(step);
      };

      tickRafRef.current = requestAnimationFrame(step);
    },
    [stopTickLoop]
  );

  const spin = useCallback(async () => {
    if (!enabled.length || spinning || !discRef.current) return;
    const chosenIndex = randomIndex(enabled.length);
    const turns = getSpinTurnsForDuration(durationSeconds);
    const plan = computeSpinPlan(enabled.length, angleRef.current, chosenIndex, turns);

    setWinnerSector(null);
    setLiveTicker("");
    onSpinStart();

    if (soundEnabledRef.current) {
      playSpinStartSound();
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const durationMs = reduced ? 100 : durationSeconds * 1000;
    if (!reduced) {
      startSpinTelemetry(plan.sliceCount, enabled, durationMs);
    }

    try {
      const profile = spinProfileRef.current;
      const keyframes: Keyframe[] = reduced
        ? [
            { transform: `rotate(${plan.startAngle}deg)` },
            { transform: `rotate(${plan.endAngle}deg)` },
          ]
        : profile.overshootDeg > 0
        ? [
            {
              transform: `rotate(${plan.startAngle}deg)`,
              easing: "cubic-bezier(0.23, 1, 0.32, 1)",
            },
            {
              transform: `rotate(${plan.startAngle - profile.windupDeg}deg)`,
              offset: profile.windupOffset,
              easing: profile.mainEasing,
            },
            {
              transform: `rotate(${plan.endAngle + profile.overshootDeg}deg)`,
              offset: profile.overshootOffset,
              easing: "cubic-bezier(0.23, 1, 0.32, 1)",
            },
            { transform: `rotate(${plan.endAngle}deg)` },
          ]
        : [
            {
              transform: `rotate(${plan.startAngle}deg)`,
              easing: "cubic-bezier(0.23, 1, 0.32, 1)",
            },
            {
              transform: `rotate(${plan.startAngle - profile.windupDeg}deg)`,
              offset: profile.windupOffset,
              easing: profile.mainEasing,
            },
            { transform: `rotate(${plan.endAngle}deg)` },
          ];

      animationRef.current = discRef.current.animate(keyframes, {
        duration: durationMs,
        fill: "forwards",
      });

      await animationRef.current.finished;
      stopTickLoop();

      if (discRef.current) {
        discRef.current.style.transform = `rotate(${plan.settledAngle}deg)`;
      }
      angleRef.current = plan.settledAngle;
      animationRef.current.cancel();

      setWinnerSector(plan.sectorIndex);
      setLiveTicker("");
      setCelebrationKey((k) => k + 1);

      if (!reduced) {
        fxRef.current?.triggerWinCelebration(effectStyleRef.current);
      }
      if (soundEnabledRef.current) {
        playWinChime(effectStyleRef.current);
      }

      onSpinFinish(enabled[chosenIndex]);
    } catch {
      stopTickLoop();
      setLiveTicker("");
      /* Animation cancelled on unmount or wheel switch. */
    } finally {
      onSpinEnd();
    }
  }, [
    durationSeconds,
    enabled,
    onSpinEnd,
    onSpinFinish,
    onSpinStart,
    spinning,
    startSpinTelemetry,
    stopTickLoop,
  ]);

  // Ergonomic Ctrl/Cmd + Enter shortcut (safe with IME composition and open dialogs)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      if (shortcutBlocked || spinning || !enabled.length) return;
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        void spin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled.length, shortcutBlocked, spin, spinning]);

  const count = Math.min(enabled.length, MAX_RENDERED_SLICES);
  const hasSettledResult = Boolean(result && !spinning);
  const canSpin = enabled.length > 0 && !spinning;
  const settledOption =
    resultId && wheel ? wheel.options.find((o) => o.id === resultId) : undefined;
  const displayResult = settledOption?.name || result;
  const resultNote = settledOption?.note;
  const safeResultUrl = getSafeOptionUrl(settledOption?.url);

  const buildSlicePath = (index: number, radius = SLICE_RADIUS) => {
    const a = (index * 2 * Math.PI) / count - Math.PI / 2;
    const b = ((index + 1) * 2 * Math.PI) / count - Math.PI / 2;
    const x1 = roundCoord(DISC_CENTER + radius * Math.cos(a));
    const y1 = roundCoord(DISC_CENTER + radius * Math.sin(a));
    const x2 = roundCoord(DISC_CENTER + radius * Math.cos(b));
    const y2 = roundCoord(DISC_CENTER + radius * Math.sin(b));
    return `M ${DISC_CENTER} ${DISC_CENTER} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`;
  };

  return (
    <section
      className="stage order-first lg:order-none px-4 py-5 sm:px-6 sm:py-6 xl:px-8 xl:py-7"
      id="turntable-stage"
      data-fx-style={effectStyle}
      aria-labelledby="turntable-heading"
    >
      <button
        type="button"
        className="stage-focus-toggle"
        aria-expanded={!sidebarCollapsed}
        aria-controls="workspace-editor"
        aria-label={
          sidebarCollapsed
            ? "展開左側編輯欄"
            : "切換至專注模式（收合左側編輯欄）"
        }
        title={sidebarCollapsed ? "展開編輯欄" : "專注模式（收合編輯欄）"}
        onClick={onToggleSidebar}
      >
        {sidebarCollapsed ? (
          <svg
            className="btn-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="18" height="18" x="3" y="3" rx="2.5" />
            <path d="M9 3v18" />
            <path d="m14 9 3 3-3 3" />
          </svg>
        ) : (
          <svg
            className="btn-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="18" height="18" x="3" y="3" rx="2.5" />
            <path d="M9 3v18" />
            <path d="m16 15-3-3 3-3" />
          </svg>
        )}
      </button>

      <div className="stage-layout">
        <div className="stage-title">
          <h1 id="turntable-heading" tabIndex={-1} className="text-2xl sm:text-[28px]">
            {wheel?.name || "建立你的第一個轉盤"}
          </h1>
          <p className="text-sm">
            {enabled.length
              ? `${enabled.length} 個選項`
              : sidebarCollapsed
              ? "點左側按鈕展開編輯欄即可加入選項"
              : "在左側加入並啟用選項即可開始"}
          </p>
        </div>

        <div className="stage-wheel-col">
          <div
            className="wheel-wrap"
            data-spinning={spinning || undefined}
            data-settled={hasSettledResult || undefined}
            data-can-spin={canSpin || undefined}
          >
        <div className="wheel-halo" aria-hidden="true" />
        <div className="wheel-chassis" aria-hidden="true" />

        {/* High-FPS Canvas 2D FX Overlay (orbital comets, pointer sparks, 3D confetti, aurora, fireworks) */}
        <TurntableCanvasFx ref={fxRef} effectStyle={effectStyle} />

        <div
          className="disc"
          ref={discRef}
          data-has-winner={winnerSector !== null || undefined}
        >
          <svg
            viewBox={`0 0 ${DISC_SIZE} ${DISC_SIZE}`}
            shapeRendering="geometricPrecision"
            role="img"
            aria-label={`轉盤，${enabled.length} 個可選項目，完整名稱見選項清單`}
          >
            <defs>
              <clipPath id={clipId}>
                <circle cx={DISC_CENTER} cy={DISC_CENTER} r={SLICE_RADIUS} />
              </clipPath>
            </defs>

            <g clipPath={`url(#${clipId})`}>
              {count === 1 ? (
                <g className="disc-slice" data-winner={winnerSector === 0 || undefined}>
                  <circle cx={DISC_CENTER} cy={DISC_CENTER} r={SLICE_RADIUS} fill={SLICE_COLORS[0]} />
                  {winnerSector === 0 && (
                    <>
                      <circle cx={DISC_CENTER} cy={DISC_CENTER} r={SLICE_RADIUS - 6} className="disc-winner-glow" />
                      <circle cx={DISC_CENTER} cy={DISC_CENTER} r={SLICE_RADIUS - 6} className="disc-winner-outline" />
                    </>
                  )}
                  <text
                    x={DISC_CENTER}
                    y={155}
                    className="disc-label-single"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {enabled[0].name.length > 10
                      ? enabled[0].name.slice(0, 9) + "…"
                      : enabled[0].name}
                  </text>
                </g>
              ) : (
                <>
                  {Array.from({ length: count }, (_, i) => {
                    const a = (i * 2 * Math.PI) / count - Math.PI / 2;
                    const b = ((i + 1) * 2 * Math.PI) / count - Math.PI / 2;
                    const mid = (a + b) / 2;
                    const isWinner = winnerSector === i;
                    const d = buildSlicePath(i);
                    const labelRadius = count <= 16 ? 176 : 236;
                    const tx = roundCoord(DISC_CENTER + labelRadius * Math.cos(mid));
                    const ty = roundCoord(DISC_CENTER + labelRadius * Math.sin(mid));
                    return (
                      <g key={i} className="disc-slice" data-winner={isWinner || undefined}>
                        <path
                          d={d}
                          fill={SLICE_COLORS[i % SLICE_COLORS.length]}
                          stroke="none"
                        />
                        {isWinner && <path d={d} className="disc-winner-glow" />}
                        {count <= 16 && (
                          <text
                            x={tx}
                            y={ty}
                            className="disc-label"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${((mid * 180) / Math.PI + 90).toFixed(2)}, ${tx}, ${ty})`}
                          >
                            {enabled[i].name.length > 7
                              ? enabled[i].name.slice(0, 6) + "…"
                              : enabled[i].name}
                          </text>
                        )}
                        {count > 16 && enabled.length <= MAX_RENDERED_SLICES && (
                          <text
                            x={tx}
                            y={ty}
                            className="disc-label-num"
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {i + 1}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Crisp radial spoke dividers (no jagged perimeter stroke) */}
                  <g className="disc-spokes" aria-hidden="true">
                    {Array.from({ length: count }, (_, i) => {
                      const a = (i * 2 * Math.PI) / count - Math.PI / 2;
                      return (
                        <line
                          key={i}
                          x1={DISC_CENTER}
                          y1={DISC_CENTER}
                          x2={roundCoord(DISC_CENTER + SLICE_RADIUS * Math.cos(a))}
                          y2={roundCoord(DISC_CENTER + SLICE_RADIUS * Math.sin(a))}
                          stroke="var(--wheel-line)"
                          strokeWidth={count > 30 ? "1.4" : "2.2"}
                        />
                      );
                    })}
                  </g>

                  {winnerSector !== null && winnerSector < count && (
                    <path
                      d={buildSlicePath(winnerSector, SLICE_RADIUS - 5)}
                      className="disc-winner-outline"
                    />
                  )}
                </>
              )}
              {!count && (
                <circle
                  cx={DISC_CENTER}
                  cy={DISC_CENTER}
                  r={SLICE_RADIUS}
                  fill="var(--surface-muted)"
                />
              )}
            </g>
          </svg>
        </div>

        {/* Stationary precision machined bezel overlay — masks spinning disc seam cleanly */}
        <svg
          className="wheel-rim-overlay"
          viewBox="0 0 640 640"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {/* Subtle stationary enamel sheen */}
          <circle cx="320" cy="320" r="275" fill={`url(#${sheenId})`} />

          {/* Smooth enamel rim covering spinning disc edge (r 274..294) */}
          <circle
            cx="320"
            cy="320"
            r="284"
            fill="none"
            stroke="var(--wheel-rim)"
            strokeWidth="20"
          />
          {/* Crisp inner & outer precision hairlines */}
          <circle
            cx="320"
            cy="320"
            r="274.5"
            fill="none"
            stroke="var(--line-strong)"
            strokeWidth="1.6"
          />
          <circle
            cx="320"
            cy="320"
            r="294"
            fill="none"
            stroke="var(--control-border)"
            strokeWidth="1.6"
          />
          {/* Winner accent bezel glow ring */}
          <circle
            cx="320"
            cy="320"
            r="284"
            fill="none"
            className="wheel-rim-accent"
          />
        </svg>

        <svg ref={pointerRef} className="pointer" viewBox="0 0 34 46" aria-hidden="true">
          <defs>
            <linearGradient id={pointerGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-bright)" />
              <stop offset="55%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--accent-solid-end)" />
            </linearGradient>
          </defs>
          <path
            d="M17 44L4.4 13.4C2.8 9.5 5.6 5 9.8 5H24.2C28.4 5 31.2 9.5 29.6 13.4L17 44Z"
            fill={`url(#${pointerGradId})`}
            stroke="var(--surface)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="17" cy="13.5" r="4.6" fill="var(--surface)" />
          <circle cx="17" cy="13.5" r="2.1" fill="var(--accent)" />
        </svg>

        {/* Interactive Center "轉" Hub Trigger */}
        <button
          type="button"
          className="hub"
          disabled={!canSpin}
          onClick={() => void spin()}
          aria-label={
            spinning
              ? "轉盤轉動中"
              : enabled.length
              ? "點擊中間的轉開始轉動轉盤"
              : "請先新增並啟用選項再轉動"
          }
          title={canSpin ? "點擊「轉」立即轉動" : undefined}
        >
          <span className="hub-orbit" aria-hidden="true" />
          <span className="hub-ring hub-ring--1" aria-hidden="true" />
          <span className="hub-ring hub-ring--2" aria-hidden="true" />
          <span className="hub-char" aria-hidden="true">
            轉
          </span>
        </button>
          </div>
        </div>

        <div className="stage-controls-col">
          <div className={`result ${result ? "has-result" : ""} ${spinning ? "is-spinning" : ""}`}>
            {result && <span className="result-sheen" key={celebrationKey} aria-hidden="true" />}
            <div role="status" aria-live="polite" aria-atomic="true" className="result-readout">
              <span>
                {result
                  ? "這次決定是"
                  : spinning
                  ? "抽選中…"
                  : "等待抽選"}
              </span>
              {spinning && liveTicker && (
                <strong className="result-live-ticker" aria-hidden="true">
                  {liveTicker}
                </strong>
              )}
              {result && !spinning && <strong>{displayResult}</strong>}
              {result && !spinning && resultNote && (
                <p className="result-note">{resultNote}</p>
              )}
            </div>
            {result && !spinning && safeResultUrl && (
              <div className="result-actions">
                <div className="link-split-pill" role="group" aria-label="選項連結操作">
                  <a
                    href={safeResultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-split-open"
                  >
                    <svg
                      className="btn-icon"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <path
                        d="M11 4.5h4.5V9M15.2 4.8L9.5 10.5M14.5 11.5v3a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 4.5 14.5v-7A1.5 1.5 0 0 1 6 6h3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>連結</span>
                    <span className="visually-hidden">（另開新分頁）</span>
                  </a>
                  <span className="link-split-divider" aria-hidden="true" />
                  <CopyLinkButton
                    url={safeResultUrl}
                    label="複製連結"
                    iconOnly
                    className="link-split-copy"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="spin-actions">
            <button
              type="button"
              className="spin-button"
              disabled={!canSpin}
              onClick={() => void spin()}
            >
              {spinning ? "抽選中…" : result ? "再轉一次 ↻" : "開始轉盤 ↻"}
            </button>
            {enabled.length > 0 && (
              <span className="kbd-hint" aria-hidden="true">
                <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Enter</kbd>
              </span>
            )}
          </div>

          {enabled.length > 16 && (
            <p className="wheel-hint">
              {enabled.length > MAX_RENDERED_SLICES
                ? "盤面以分組色塊呈現，各選項抽中機率相同。"
                : "盤面編號對應清單順序。"}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
