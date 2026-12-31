"use client";

import {
  type DragEvent,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { type Data, MAX_IMPORT_BYTES } from "../lib/data";
import { type EffectStyleId, type ThemeEditionId } from "../lib/preferences";
import {
  type ParsedImport,
  parseImportContent,
  serializeAllBackup,
} from "../lib/wheel-domain";

export type SettingsSharedProps = {
  data: Data;
  separated: boolean;
  dedupe: boolean;
  themeEdition: ThemeEditionId;
  effectStyle: EffectStyleId;
  soundEnabled: boolean;
  spinning: boolean;
  onThemeEditionChange: (edition: ThemeEditionId) => void;
  onEffectStyleChange: (style: EffectStyleId) => void;
  onPreviewFx: () => void;
  onSoundEnabledChange: (enabled: boolean) => void;
  onImportFileParsed: (payload: ParsedImport) => void;
  onDurationChange: (duration: number) => void;
  onDownload: (fileName: string, content: string, mimeType: string) => void;
  onMessage: (message: string) => void;
};

export function handleTablistArrowKey<T extends string>(
  event: KeyboardEvent<HTMLButtonElement>,
  items: readonly T[],
  current: T,
  onSelect: (next: T) => void,
  buttonRefs: MutableRefObject<Array<HTMLButtonElement | null>>
) {
  const index = items.indexOf(current);
  if (index === -1) return;
  let nextIndex = -1;
  if (event.key === "ArrowRight") nextIndex = (index + 1) % items.length;
  else if (event.key === "ArrowLeft") nextIndex = (index - 1 + items.length) % items.length;
  else if (event.key === "Home") nextIndex = 0;
  else if (event.key === "End") nextIndex = items.length - 1;
  if (nextIndex === -1) return;
  event.preventDefault();
  const nextId = items[nextIndex];
  onSelect(nextId);
  buttonRefs.current[nextIndex]?.focus();
  buttonRefs.current[nextIndex]?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
  });
}

export function SoundToggleRow({
  soundEnabled,
  onSoundEnabledChange,
}: {
  soundEnabled: boolean;
  onSoundEnabledChange: (enabled: boolean) => void;
}) {
  return (
    <div className="sound-toggle-row">
      <div className="sound-toggle-copy">
        <strong>撥針與揭曉音效</strong>
        <span className="muted">純瀏覽器即時合成棘輪撥動聲與和弦提示音</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={soundEnabled}
        className="toggle-switch"
        onClick={() => onSoundEnabledChange(!soundEnabled)}
      >
        <span className="toggle-switch-track" aria-hidden="true">
          <span className="toggle-switch-thumb" />
        </span>
        <span className="toggle-switch-label">{soundEnabled ? "已開啟" : "靜音"}</span>
      </button>
    </div>
  );
}

export function BackupSection({
  data,
  separated,
  dedupe,
  onImportFileParsed,
  onDownload,
  onMessage,
}: Pick<
  SettingsSharedProps,
  | "data"
  | "separated"
  | "dedupe"
  | "onImportFileParsed"
  | "onDownload"
  | "onMessage"
>) {
  const [dragging, setDragging] = useState(false);

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      onMessage("請選擇 5 MB 以內的檔案。");
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseImportContent(file.name, text, { separated, dedupe });
      onMessage("");
      onImportFileParsed(parsed);
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "檔案讀取失敗。");
    }
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFileChange(file);
    }
  };

  return (
    <div className="settings-section-stack">
      <div>
        <span className="field-label">匯入檔案</span>
        <label
          className="file-dropzone"
          data-dragging={dragging || undefined}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <span className="file-dropzone-title">選擇或拖曳 JSON / TXT 檔案</span>
          <span className="muted">上傳後將先與現有轉盤比對分析，再決定覆蓋全部或單純加入（上限 5 MB）</span>
          <input
            type="file"
            accept=".txt,.json"
            onChange={(e) => {
              void handleFileChange(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <div>
        <span className="field-label">匯出備份</span>
        <div className="export-buttons export-buttons-single">
          <button
            type="button"
            className="export-primary-btn"
            onClick={() =>
              onDownload("pickloop-backup.json", serializeAllBackup(data), "application/json")
            }
          >
            匯出全部轉盤（JSON）
          </button>
        </div>
        <p className="muted">
          單一 JSON 備份檔會完整保留所有轉盤、選項、停用狀態與註解連結。
        </p>
      </div>
    </div>
  );
}

/* ==========================================================================
   Slide-Over Modal <dialog> Settings Drawer (Production: Sound + Backup only)
   ========================================================================== */

export function SettingsDrawer({
  open,
  onClose,
  headerSlot,
  extraSectionSlot,
  ...props
}: SettingsSharedProps & {
  open: boolean;
  onClose: () => void;
  headerSlot?: ReactNode;
  extraSectionSlot?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closingTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const beginAnimatedClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;
    if (closingTimerRef.current !== null) {
      window.clearTimeout(closingTimerRef.current);
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      dialog.close();
      return;
    }
    dialog.setAttribute("data-closing", "");
    closingTimerRef.current = window.setTimeout(() => {
      closingTimerRef.current = null;
      dialog.removeAttribute("data-closing");
      if (dialog.open) dialog.close();
    }, 220);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.showModal();
    } else if (!open && dialog.open) {
      beginAnimatedClose();
    }
  }, [beginAnimatedClose, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.removeAttribute("data-closing");
      onCloseRef.current();
    };

    const handleCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        beginAnimatedClose();
      }
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      if (closingTimerRef.current !== null) {
        window.clearTimeout(closingTimerRef.current);
      }
    };
  }, [beginAnimatedClose]);

  return (
    <dialog
      ref={dialogRef}
      className="settings-drawer-dialog"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (sheetRef.current && !sheetRef.current.contains(event.target as Node)) {
          beginAnimatedClose();
        }
      }}
    >
      <div ref={sheetRef} className="settings-drawer-sheet">
        <div className="settings-drawer-header">
          <div>
            <h2 id={titleId}>偏好與系統設定</h2>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            aria-label="關閉設定抽屜"
            autoFocus
            onClick={beginAnimatedClose}
          >
            ×
          </button>
        </div>

        {headerSlot && <div className="settings-drawer-switcher">{headerSlot}</div>}

        <div className="settings-drawer-body">
          {extraSectionSlot ? (
            extraSectionSlot
          ) : (
            <section className="drawer-card">
              <h3>音效設定</h3>
              <SoundToggleRow
                soundEnabled={props.soundEnabled}
                onSoundEnabledChange={props.onSoundEnabledChange}
              />
            </section>
          )}

          <section className="drawer-card">
            <h3>資料匯入與備份</h3>
            <BackupSection
              data={props.data}
              separated={props.separated}
              dedupe={props.dedupe}
              onImportFileParsed={props.onImportFileParsed}
              onDownload={props.onDownload}
              onMessage={props.onMessage}
            />
          </section>
        </div>
      </div>
    </dialog>
  );
}
