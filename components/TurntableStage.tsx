"use client";

import { useCallback, useEffect, useRef } from "react";
import { type Option, type Wheel, randomIndex } from "../lib/data";
import { MAX_RENDERED_SLICES, computeSpinPlan } from "../lib/wheel-domain";

const SLICE_COLORS = [
  "var(--slice-1)",
  "var(--slice-2)",
  "var(--slice-3)",
  "var(--slice-4)",
  "var(--slice-5)",
  "var(--slice-6)",
];

export type TurntableStageProps = {
  wheel: Wheel | undefined;
  enabled: Option[];
  durationSeconds: number;
  spinning: boolean;
  result: string;
  resultId: string;
  shortcutBlocked: boolean;
  onSpinStart: () => void;
  onSpinFinish: (winner: Option) => void;
  onSpinEnd: () => void;
  onDisableResult: (optionId: string, optionName: string) => void;
};

export function TurntableStage({
  wheel,
  enabled,
  durationSeconds,
  spinning,
  result,
  resultId,
  shortcutBlocked,
  onSpinStart,
  onSpinFinish,
  onSpinEnd,
  onDisableResult,
}: TurntableStageProps) {
  const discRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const angleRef = useRef(0);

  // Reset disc position cleanly when switching or deleting wheels
  useEffect(() => {
    animationRef.current?.cancel();
    animationRef.current = null;
    angleRef.current = 0;
    if (discRef.current) {
      discRef.current.style.transform = "rotate(0deg)";
    }
  }, [wheel?.id]);

  // Cancel animation on unmount
  useEffect(() => {
    return () => {
      animationRef.current?.cancel();
    };
  }, []);

  const spin = useCallback(async () => {
    if (!enabled.length || spinning || !discRef.current) return;
    const chosenIndex = randomIndex(enabled.length);
    const plan = computeSpinPlan(enabled.length, angleRef.current, chosenIndex);

    onSpinStart();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      animationRef.current = discRef.current.animate(
        [
          { transform: `rotate(${plan.startAngle}deg)` },
          { transform: `rotate(${plan.endAngle}deg)` },
        ],
        {
          duration: reduced ? 100 : durationSeconds * 1000,
          easing: "cubic-bezier(.12,.75,.12,1)",
          fill: "forwards",
        }
      );
      await animationRef.current.finished;
      if (discRef.current) {
        discRef.current.style.transform = `rotate(${plan.settledAngle}deg)`;
      }
      angleRef.current = plan.settledAngle;
      animationRef.current.cancel();
      onSpinFinish(enabled[chosenIndex]);
    } catch {
      /* Animation cancelled on unmount or wheel switch. */
    } finally {
      onSpinEnd();
    }
  }, [durationSeconds, enabled, onSpinEnd, onSpinFinish, onSpinStart, spinning]);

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

  return (
    <section className="stage" id="turntable-stage" aria-labelledby="turntable-heading">
      <div className="stage-title">
        <span className="eyebrow">留一點空間，給意想不到</span>
        <h1 id="turntable-heading" tabIndex={-1}>
          {wheel?.name || "從一個念頭開始"}
        </h1>
        <p>
          {enabled.length
            ? `${enabled.length} 個可能，讓轉盤幫你選一個。`
            : "在左側加入並啟用選項，就可以開始。"}
        </p>
      </div>

      <div className="wheel-wrap" data-spinning={spinning || undefined}>
        <svg className="wheel-bezel" viewBox="0 0 440 440" aria-hidden="true">
          <circle
            cx="220"
            cy="220"
            r="216"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 6"
          />
          {Array.from({ length: 12 }, (_, idx) => {
            const deg = idx * 30;
            return (
              <line
                key={deg}
                x1="220"
                y1="2"
                x2="220"
                y2="10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                transform={`rotate(${deg} 220 220)`}
              />
            );
          })}
        </svg>

        <svg className="pointer" viewBox="0 0 28 38" aria-hidden="true">
          <path
            d="M14 36L3 10C1.8 7.2 3.8 4 7 4H21C24.2 4 26.2 7.2 25 10L14 36Z"
            fill="var(--accent)"
          />
          <circle cx="14" cy="10" r="3.5" fill="var(--surface)" />
        </svg>

        <div className="disc" ref={discRef}>
          <svg
            viewBox="0 0 400 400"
            role="img"
            aria-label={`轉盤，${enabled.length} 個可選項目，完整名稱見選項清單`}
          >
            {count === 1 ? (
              <>
                <circle cx="200" cy="200" r="196" fill={SLICE_COLORS[0]} />
                <text x="200" y="110" textAnchor="middle" dominantBaseline="middle">
                  {enabled[0].name.length > 10
                    ? enabled[0].name.slice(0, 9) + "…"
                    : enabled[0].name}
                </text>
              </>
            ) : (
              Array.from({ length: count }, (_, i) => {
                const a = (i * 2 * Math.PI) / count - Math.PI / 2;
                const b = ((i + 1) * 2 * Math.PI) / count - Math.PI / 2;
                const mid = (a + b) / 2;
                return (
                  <g key={i}>
                    <path
                      d={`M 200 200 L ${200 + 196 * Math.cos(a)} ${
                        200 + 196 * Math.sin(a)
                      } A 196 196 0 0 1 ${200 + 196 * Math.cos(b)} ${
                        200 + 196 * Math.sin(b)
                      } Z`}
                      fill={SLICE_COLORS[i % SLICE_COLORS.length]}
                      stroke="var(--wheel-line)"
                      strokeWidth="1.5"
                    />
                    {count <= 16 && (
                      <text
                        x={200 + 126 * Math.cos(mid)}
                        y={200 + 126 * Math.sin(mid)}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${(mid * 180) / Math.PI + 90}, ${
                          200 + 126 * Math.cos(mid)
                        }, ${200 + 126 * Math.sin(mid)})`}
                      >
                        {enabled[i].name.length > 7
                          ? enabled[i].name.slice(0, 6) + "…"
                          : enabled[i].name}
                      </text>
                    )}
                    {count > 16 && enabled.length <= MAX_RENDERED_SLICES && (
                      <text
                        x={200 + 171 * Math.cos(mid)}
                        y={200 + 171 * Math.sin(mid)}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {i + 1}
                      </text>
                    )}
                  </g>
                );
              })
            )}
            {!count && <circle cx="200" cy="200" r="196" fill="var(--surface-muted)" />}
          </svg>
        </div>

        <div className="hub" aria-hidden="true">
          念
        </div>
      </div>

      <p className="wheel-hint">
        {enabled.length > MAX_RENDERED_SLICES
          ? "選項較多，盤面以分組色塊呈現；每個啟用選項的抽中機率相同。"
          : enabled.length > 16
          ? "盤面數字對應已啟用選項的順序，完整名稱見清單。"
          : "每個啟用的選項，都有相同機會。"}
      </p>

      <div className="spin-actions">
        <button
          type="button"
          className="spin-button"
          disabled={!enabled.length || spinning}
          onClick={() => void spin()}
        >
          {spinning ? "念頭轉動中…" : result ? "再轉一次 ↻" : "轉個念 ↻"}
        </button>
        {enabled.length > 0 && (
          <span className="kbd-hint" aria-hidden="true">
            快捷鍵 <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Enter</kbd>
          </span>
        )}
      </div>

      <div className={`result ${result ? "has-result" : ""}`}>
        <div role="status" aria-live="polite" aria-atomic="true" className="result-readout">
          <span>
            {result
              ? "這次，就決定是"
              : spinning
              ? "讓答案慢慢靠近…"
              : "下一個答案，等你轉出來。"}
          </span>
          {result && <strong>{result}</strong>}
        </div>
        {result && resultId && wheel && (
          <div className="result-actions">
            <button
              type="button"
              onClick={() => onDisableResult(resultId, result)}
            >
              本輪暫時停用此項
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
