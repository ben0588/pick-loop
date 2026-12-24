"use client";

import { useEffect, useRef, useState } from "react";
import { copyTextToClipboard } from "../lib/clipboard";

type CopyState = "idle" | "copied" | "failed";

// Track the last screen-reader announcement page-wide so repeated identical messages
// differ with a trailing no-break space (VoiceOver skips duplicate live-region text).
let lastCopyAnnouncement = "";

export type CopyLinkButtonProps = {
  url: string;
  label?: string;
  iconOnly?: boolean;
  className?: string;
};

export function CopyLinkButton({
  url,
  label = "複製連結",
  iconOnly = false,
  className = "",
}: CopyLinkButtonProps) {
  const [status, setStatus] = useState<CopyState>("idle");
  const [liveMessage, setLiveMessage] = useState("");
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    clearTimers();
    setStatus("idle");
    setLiveMessage("");
    return clearTimers;
  }, [url]);

  const handleCopy = async () => {
    clearTimers();
    const ok = await copyTextToClipboard(url);
    const nextState: CopyState = ok ? "copied" : "failed";
    setStatus(nextState);

    let announcement = ok ? "已複製" : "複製失敗";
    if (announcement === lastCopyAnnouncement) {
      announcement += "\u00A0";
    }
    lastCopyAnnouncement = announcement;

    setLiveMessage("");
    rafRef.current = requestAnimationFrame(() => {
      setLiveMessage(announcement);
      rafRef.current = null;
    });

    timerRef.current = window.setTimeout(() => {
      setStatus("idle");
      setLiveMessage("");
      timerRef.current = null;
    }, 2000);
  };

  const buttonText =
    status === "copied" ? "已複製" : status === "failed" ? "複製失敗" : label;

  return (
    <span className="copy-action-wrap">
      <button
        type="button"
        className={className}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? buttonText : undefined}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        onClick={() => void handleCopy()}
      >
        {status === "copied" ? (
          <svg
            className="btn-icon"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            aria-hidden="true"
          >
            <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : status === "failed" ? (
          <svg
            className="btn-icon"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="M10 6.5v4.2M10 13.5h.01" strokeLinecap="round" />
          </svg>
        ) : (
          <svg
            className="btn-icon"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <rect x="7" y="7" width="9.5" height="9.5" rx="2" />
            <path
              d="M13 7V5.5A2 2 0 0 0 11 3.5H5.5A2 2 0 0 0 3.5 5.5V11A2 2 0 0 0 5.5 13H7"
              strokeLinecap="round"
            />
          </svg>
        )}
        {!iconOnly && <span>{buttonText}</span>}
      </button>
      <span
        className={iconOnly ? "copy-tip" : "visually-hidden"}
        role="status"
        aria-live="polite"
        data-visible={iconOnly && status !== "idle" ? "" : undefined}
        data-state={status !== "idle" ? status : undefined}
      >
        {liveMessage}
      </span>
    </span>
  );
}
