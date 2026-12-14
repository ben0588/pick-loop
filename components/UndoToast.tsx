"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

export type UndoToastEntry = {
  id: number;
  label: string;
};

export type UndoToastProps = {
  entry: UndoToastEntry | null;
  suppressed: boolean;
  durationMs?: number;
  onUndo: () => void;
  onDismiss: () => void;
};

type DocumentWithAriaNotify = Document & {
  ariaNotify?: (message: string, options?: { priority?: "normal" | "high" }) => void;
};

export function UndoToast({
  entry,
  suppressed,
  durationMs = 6000,
  onUndo,
  onDismiss,
}: UndoToastProps) {
  const [paused, setPaused] = useState(false);
  const [liveText, setLiveText] = useState("");
  const toastRef = useRef<HTMLDivElement>(null);
  const remainingRef = useRef(durationMs);
  const startedAtRef = useRef(0);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  // Reset countdown whenever a new undo entry arrives
  useEffect(() => {
    remainingRef.current = durationMs;
    setPaused(false);
  }, [entry?.id, durationMs]);

  // Announce toast via ariaNotify() when available, falling back to pre-mounted live region
  useEffect(() => {
    if (!entry || suppressed) {
      setLiveText("");
      return;
    }
    const announcement = `${entry.label} 可使用復原動作。`;
    const doc = document as DocumentWithAriaNotify;
    if (typeof doc.ariaNotify === "function") {
      try {
        doc.ariaNotify(announcement, { priority: "normal" });
        setLiveText("");
        return;
      } catch {
        /* Fall back to ARIA live region */
      }
    }
    setLiveText(announcement);
  }, [entry, suppressed]);

  // Auto-dismiss timer that pauses while hovered, focused, or suppressed
  useEffect(() => {
    if (!entry || suppressed || paused) return;

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismissRef.current();
    }, remainingRef.current);

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(400, remainingRef.current - elapsed);
    };
  }, [entry, suppressed, paused]);

  const handleManualClose = () => {
    const focusInside = toastRef.current?.contains(document.activeElement);
    onDismiss();
    if (focusInside) {
      document.getElementById("turntable-heading")?.focus();
    }
  };

  return (
    <>
      <div className="sr-only-live" aria-live="polite" aria-atomic="true">
        {liveText}
      </div>
      <div className="toast-region" role="region" aria-label="操作通知">
        {entry && !suppressed && (
          <div
            ref={toastRef}
            key={entry.id}
            className="undo-toast"
            style={{ "--toast-duration": `${durationMs}ms` } as CSSProperties}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setPaused(false);
              }
            }}
          >
            <span className="undo-toast-text">{entry.label}</span>
            <div className="undo-toast-actions">
              <button
                type="button"
                className="primary-solid undo-toast-undo"
                onClick={onUndo}
              >
                復原
              </button>
              <button
                type="button"
                className="undo-toast-close"
                aria-label="關閉通知"
                onClick={handleManualClose}
              >
                ×
              </button>
            </div>
            <span className="undo-toast-progress" aria-hidden="true" />
          </div>
        )}
      </div>
    </>
  );
}
