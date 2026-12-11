"use client";

import {
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react";
import { type Data, type Wheel, MAX_IMPORT_BYTES } from "../lib/data";
import {
  EFFECT_STYLE_PRESETS,
  type EffectStyleId,
  type PaletteId,
} from "../lib/preferences";
import {
  type ImportMode,
  type ParsedImport,
  parseImportContent,
  serializeAllBackup,
  serializeOptionsTxt,
  serializeWheelBackup,
} from "../lib/wheel-domain";

export type SettingsSharedProps = {
  data: Data;
  wheel: Wheel | undefined;
  separated: boolean;
  dedupe: boolean;
  importMode: ImportMode;
  pendingImport: ParsedImport | null;
  palette: PaletteId;
  effectStyle: EffectStyleId;
  soundEnabled: boolean;
  spinning: boolean;
  onPaletteChange: (palette: PaletteId) => void;
  onEffectStyleChange: (style: EffectStyleId) => void;
  onPreviewFx: () => void;
  onSoundEnabledChange: (enabled: boolean) => void;
  onImportModeChange: (mode: ImportMode) => void;
  onPendingImportChange: (payload: ParsedImport | null) => void;
  onConfirmImport: () => void;
  onDurationChange: (duration: number) => void;
  onDownload: (fileName: string, content: string, mimeType: string) => void;
  onMessage: (message: string) => void;
};

const DURATION_OPTIONS = [
  { value: 2, label: "2秒", desc: "極速" },
  { value: 4, label: "4秒", desc: "輕快" },
  { value: 6, label: "6秒", desc: "標準" },
  { value: 8, label: "8秒", desc: "懸念" },
  { value: 12, label: "12秒", desc: "超長" },
] as const;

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

export function EffectsSection({
  duration,
  effectStyle,
  soundEnabled,
  spinning,
  onDurationChange,
  onEffectStyleChange,
  onPreviewFx,
  onSoundEnabledChange,
}: {
  duration: number;
  effectStyle: EffectStyleId;
  soundEnabled: boolean;
  spinning: boolean;
  onDurationChange: (duration: number) => void;
  onEffectStyleChange: (style: EffectStyleId) => void;
  onPreviewFx: () => void;
  onSoundEnabledChange: (enabled: boolean) => void;
}) {
  const fxLabelId = useId();
  const durationLabelId = useId();

  return (
    <div className="settings-section-stack">
      <div>
        <div className="field-label-row">
          <span className="field-label" id={fxLabelId}>
            落定與旋轉特效
          </span>
          <button
            type="button"
            className="fx-preview-btn"
            disabled={spinning}
            onClick={onPreviewFx}
          >
            試放特效
          </button>
        </div>
        <div
          className="fx-grid grid grid-cols-1 sm:grid-cols-2 gap-2"
          role="group"
          aria-labelledby={fxLabelId}
        >
          {EFFECT_STYLE_PRESETS.map((preset) => {
            const active = effectStyle === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className="fx-card"
                aria-pressed={active}
                onClick={() => onEffectStyleChange(preset.id)}
              >
                <span className="fx-card-top">
                  <span className="fx-card-name">
                    {active && <span aria-hidden="true">✓</span>}
                    {preset.name}
                  </span>
                  <span className="fx-card-badge">{preset.badge}</span>
                </span>
                <span className="fx-card-desc">{preset.description}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="field-label" id={durationLabelId}>
          轉盤轉動時間
        </span>
        <div
          className="duration-pills grid grid-cols-3 sm:grid-cols-5 gap-1.5"
          role="group"
          aria-labelledby={durationLabelId}
        >
          {DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="duration-pill"
              aria-pressed={duration === opt.value}
              onClick={() => onDurationChange(opt.value)}
            >
              <strong>{opt.label}</strong>
              <span>{opt.desc}</span>
            </button>
          ))}
        </div>
      </div>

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
    </div>
  );
}

export function BackupSection({
  data,
  wheel,
  separated,
  dedupe,
  importMode,
  pendingImport,
  onImportModeChange,
  onPendingImportChange,
  onConfirmImport,
  onDownload,
  onMessage,
}: Pick<
  SettingsSharedProps,
  | "data"
  | "wheel"
  | "separated"
  | "dedupe"
  | "importMode"
  | "pendingImport"
  | "onImportModeChange"
  | "onPendingImportChange"
  | "onConfirmImport"
  | "onDownload"
  | "onMessage"
>) {
  const modeLabelId = useId();

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      onMessage("請選擇 5 MB 以內的檔案。");
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseImportContent(file.name, text, { separated, dedupe });
      onPendingImportChange(parsed);
      onMessage("");
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "檔案讀取失敗。");
    }
  };

  return (
    <div className="settings-section-stack">
      <div>
        <span className="field-label" id={modeLabelId}>
          匯入檔案
        </span>
        <div className="segmented-group segmented-two" role="group" aria-labelledby={modeLabelId}>
          <button
            type="button"
            aria-pressed={importMode === "new"}
            onClick={() => onImportModeChange("new")}
          >
            建立新轉盤
          </button>
          <button
            type="button"
            disabled={!wheel}
            aria-pressed={importMode === "append"}
            onClick={() => onImportModeChange("append")}
          >
            加入目前轉盤
          </button>
        </div>

        <label className="file-dropzone">
          <span className="file-dropzone-title">選擇 TXT 或 JSON 檔案</span>
          <span className="muted">支援 5 MB 以內的 PickLoop 備份檔或純文字選項清單</span>
          <input
            type="file"
            accept=".txt,.json"
            onChange={(e) => {
              void handleFileChange(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        {pendingImport && (
          <div className="import-preview">
            <p>
              <strong>{pendingImport.fileName}</strong>：{pendingImport.wheels.length} 個轉盤、
              {pendingImport.totalOptions} 個選項
            </p>
            <div className="import-preview-actions">
              <button type="button" className="primary-solid" onClick={onConfirmImport}>
                確認匯入
              </button>
              <button type="button" onClick={() => onPendingImportChange(null)}>
                取消
              </button>
            </div>
          </div>
        )}
      </div>

      <div>
        <span className="field-label">匯出備份</span>
        <div className="export-buttons grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() =>
              onDownload("pickloop-backup.json", serializeAllBackup(data), "application/json")
            }
          >
            全部轉盤 JSON
          </button>
          <button
            type="button"
            disabled={!wheel}
            onClick={() =>
              wheel &&
              onDownload(
                "pickloop-wheel.json",
                serializeWheelBackup(data, wheel),
                "application/json"
              )
            }
          >
            目前轉盤 JSON
          </button>
          <button
            type="button"
            disabled={!wheel}
            onClick={() =>
              wheel &&
              onDownload(
                "pickloop-options.txt",
                serializeOptionsTxt(wheel),
                "text/plain;charset=utf-8"
              )
            }
          >
            目前選項 TXT
          </button>
        </div>
        <p className="muted">
          JSON 保留標籤與停用狀態；TXT 包含全部選項名稱，每行一項。
        </p>
      </div>
    </div>
  );
}

/* ==========================================================================
   Slide-Over Modal <dialog> Settings Drawer (Production default)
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
          <section className="drawer-card">
            <h3>特效與轉動節奏</h3>
            <EffectsSection
              duration={props.data.settings.duration}
              effectStyle={props.effectStyle}
              soundEnabled={props.soundEnabled}
              spinning={props.spinning}
              onDurationChange={props.onDurationChange}
              onEffectStyleChange={props.onEffectStyleChange}
              onPreviewFx={() => {
                beginAnimatedClose();
                window.setTimeout(() => props.onPreviewFx(), 240);
              }}
              onSoundEnabledChange={props.onSoundEnabledChange}
            />
          </section>

          {extraSectionSlot}

          <section className="drawer-card">
            <h3>資料匯入與備份</h3>
            <BackupSection
              data={props.data}
              wheel={props.wheel}
              separated={props.separated}
              dedupe={props.dedupe}
              importMode={props.importMode}
              pendingImport={props.pendingImport}
              onImportModeChange={props.onImportModeChange}
              onPendingImportChange={props.onPendingImportChange}
              onConfirmImport={props.onConfirmImport}
              onDownload={props.onDownload}
              onMessage={props.onMessage}
            />
          </section>
        </div>
      </div>
    </dialog>
  );
}
