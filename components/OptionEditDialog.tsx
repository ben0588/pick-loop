"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  MAX_OPTION_NOTE_LENGTH,
  MAX_OPTION_URL_LENGTH,
  type Option,
  getSafeOptionUrl,
  normalizeOptionUrl,
} from "../lib/data";
import {
  attachDialogLightDismissFallback,
  closeDialogWithExit,
  supportsTopLayerExit,
} from "../lib/dialog-utils";
import { CopyLinkButton } from "./CopyLinkButton";

export type OptionEditDialogProps = {
  option: Option | null;
  onSave: (optionId: string, values: { name: string; note: string; url: string }) => string | null;
  onClose: () => void;
};

export function OptionEditDialog({ option, onSave, onClose }: OptionEditDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const titleId = useId();
  const nameId = useId();
  const noteId = useId();
  const noteHintId = useId();
  const urlId = useId();
  const urlHintId = useId();
  const urlErrorId = useId();

  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const [urlDirty, setUrlDirty] = useState(false);
  const [urlError, setUrlError] = useState("");

  const open = option !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (option) {
      setName(option.name);
      setNote(option.note ?? "");
      setUrl(option.url ?? "");
      setUrlDirty(false);
      setUrlError("");

      if (!dialog.open) {
        dialog.removeAttribute("data-closing");
        dialog.returnValue = "";
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close("");
    }
  }, [option]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      dialog.removeAttribute("data-closing");
      onCloseRef.current();
    };

    const handleCancel = (event: Event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        void closeDialogWithExit(dialog, "");
      }
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);

    const removeLightDismiss = attachDialogLightDismissFallback(dialog, () => {
      void closeDialogWithExit(dialog, "");
    });

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      removeLightDismiss?.();
    };
  }, []);

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) {
      onClose();
      return;
    }
    void closeDialogWithExit(dialog, "");
  };

  const validateUrlField = (raw: string): string => {
    const res = normalizeOptionUrl(raw);
    return res.ok ? "" : res.error;
  };

  const handleUrlBlur = () => {
    if (!urlDirty) return;
    setUrlError(validateUrlField(url));
  };

  const handleUrlChange = (next: string) => {
    setUrl(next);
    setUrlDirty(true);
    if (urlError) {
      const nextErr = validateUrlField(next);
      if (!nextErr) setUrlError("");
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!option) return;

    const validationError = validateUrlField(url);
    if (validationError) {
      setUrlError(validationError);
      urlInputRef.current?.focus();
      return;
    }

    const saveError = onSave(option.id, { name, note, url });
    if (saveError) {
      setUrlError(saveError);
      urlInputRef.current?.focus();
      return;
    }

    requestClose();
  };

  const liveSafeUrl = getSafeOptionUrl(url);
  const hasAnyMeta = Boolean(note.trim() || url.trim());
  const urlDescribedBy = urlError ? `${urlHintId} ${urlErrorId}` : urlHintId;

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog option-edit-dialog"
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="confirm-dialog-body option-edit-body">
        <div className="option-edit-head">
          <h1 id={titleId}>編輯選項細節</h1>
          <button
            type="button"
            className="option-edit-close"
            aria-label="關閉編輯視窗"
            onClick={requestClose}
          >
            ×
          </button>
        </div>

        <form className="option-edit-form" onSubmit={handleSubmit} noValidate>
          <div className="option-edit-field">
            <label className="field-label" htmlFor={nameId}>
              選項名稱
            </label>
            <input
              id={nameId}
              name="optionName"
              type="text"
              autoFocus={open}
              maxLength={120}
              enterKeyHint="next"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="option-edit-field">
            <div className="option-edit-label-row">
              <label className="field-label" htmlFor={noteId}>
                註解文字（選填）
              </label>
              <span className="option-char-count" aria-hidden="true">
                {note.length} / {MAX_OPTION_NOTE_LENGTH}
              </span>
            </div>
            <span id={noteHintId} className="option-field-hint">
              抽中此選項時會顯示於結果卡片中，可記錄地點、備忘或補充說明。
            </span>
            <textarea
              id={noteId}
              name="optionNote"
              rows={3}
              maxLength={MAX_OPTION_NOTE_LENGTH}
              aria-describedby={noteHintId}
              placeholder="例如：招牌必點豚骨拉麵、步行 5 分鐘…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="option-edit-field">
            <label className="field-label" htmlFor={urlId}>
              外部連結（選填）
            </label>
            <span id={urlHintId} className="option-field-hint">
              支援 http:// 或 https:// 網址，抽中後可直接另開分頁或複製連結。
            </span>
            <input
              ref={urlInputRef}
              id={urlId}
              name="optionUrl"
              type="url"
              inputMode="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              maxLength={MAX_OPTION_URL_LENGTH}
              placeholder="https://example.com"
              aria-invalid={urlError ? "true" : "false"}
              aria-describedby={urlDescribedBy}
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              onBlur={handleUrlBlur}
            />
            {urlError && (
              <p id={urlErrorId} className="option-field-error">
                <span role="img" aria-label="錯誤">
                  ⚠
                </span>{" "}
                {urlError}
              </p>
            )}
            {liveSafeUrl && !urlError && (
              <div className="option-url-preview">
                <div className="link-split-pill link-split-pill--compact" role="group" aria-label="預覽連結操作">
                  <a
                    href={liveSafeUrl}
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
                    url={liveSafeUrl}
                    label="複製連結"
                    iconOnly
                    className="link-split-copy"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="option-edit-footer">
            {hasAnyMeta ? (
              <button
                type="button"
                className="option-clear-meta-btn"
                onClick={() => {
                  setNote("");
                  setUrl("");
                  setUrlDirty(false);
                  setUrlError("");
                }}
              >
                清除註解與連結
              </button>
            ) : (
              <span />
            )}

            <div className="confirm-dialog-actions option-edit-actions">
              <button type="button" onClick={requestClose}>
                取消
              </button>
              <button type="submit" className="primary-solid">
                儲存變更
              </button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  );
}
