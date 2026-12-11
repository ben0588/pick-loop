"use client";

import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { type Data, type Wheel, MAX_IMPORT_BYTES } from "../lib/data";
import {
  EFFECT_STYLE_PRESETS,
  type EffectStyleId,
  PALETTE_PRESETS,
  type PaletteId,
  SETTINGS_LAYOUT_OPTIONS,
  type SettingsLayoutId,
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
  showPaletteControls?: boolean;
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

type DockTabId = "effects" | "backup" | "palette";
type FloatingSheetId = "effects" | "backup" | null;

function handleTablistArrowKey<T extends string>(
  event: KeyboardEvent<HTMLButtonElement>,
  items: readonly T[],
  current: T,
  onSelect: (next: T) => void,
  buttonRefs: React.MutableRefObject<Array<HTMLButtonElement | null>>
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

/* ==========================================================================
   Dev-Mode Switcher Bars (used on dev branch)
   ========================================================================== */

export function SettingsStyleBar({
  layout,
  onLayoutChange,
  compact = false,
}: {
  layout: SettingsLayoutId;
  onLayoutChange: (next: SettingsLayoutId) => void;
  compact?: boolean;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const ids = SETTINGS_LAYOUT_OPTIONS.map((o) => o.id);
  const currentOption =
    SETTINGS_LAYOUT_OPTIONS.find((o) => o.id === layout) ?? SETTINGS_LAYOUT_OPTIONS[0];

  return (
    <div className={`style-switcher-bar ${compact ? "is-compact" : ""}`}>
      <div className="style-switcher-head">
        <span className="style-switcher-label">開發模式 · 樣式切換</span>
        <div
          className="style-tag-tablist"
          role="tablist"
          aria-label="選擇設定介面樣式"
        >
          {SETTINGS_LAYOUT_OPTIONS.map((option, idx) => {
            const active = layout === option.id;
            return (
              <button
                key={option.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                className="style-tag-tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => onLayoutChange(option.id)}
                onKeyDown={(e) =>
                  handleTablistArrowKey(e, ids, layout, onLayoutChange, tabRefs)
                }
              >
                <span className="style-tag-badge">{option.tag}</span>
                <span className="style-tag-name">{option.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      {!compact && <p className="style-switcher-desc">{currentOption.summary}</p>}
    </div>
  );
}

export function PaletteTabBar({
  palette,
  onPaletteChange,
}: {
  palette: PaletteId;
  onPaletteChange: (next: PaletteId) => void;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const ids = PALETTE_PRESETS.map((p) => p.id);
  const activePreset =
    PALETTE_PRESETS.find((p) => p.id === palette) ?? PALETTE_PRESETS[0];

  return (
    <div className="style-switcher-bar palette-tab-bar">
      <div className="style-switcher-head">
        <span className="style-switcher-label">開發模式 · 色系切換</span>
        <div
          className="style-tag-tablist"
          role="tablist"
          aria-label="選擇五套配色方案"
        >
          {PALETTE_PRESETS.map((preset, idx) => {
            const active = palette === preset.id;
            return (
              <button
                key={preset.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                className="style-tag-tab palette-tab-btn"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => onPaletteChange(preset.id)}
                onKeyDown={(e) =>
                  handleTablistArrowKey(e, ids, palette, onPaletteChange, tabRefs)
                }
              >
                <span className="style-tag-badge">{preset.code}</span>
                <span className="palette-tab-dots" aria-hidden="true">
                  {preset.swatches.map((hex, dotIdx) => (
                    <span
                      key={dotIdx}
                      className="palette-swatch-dot"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
                <span className="style-tag-name">{preset.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="style-switcher-desc">{activePreset.psychology}</p>
    </div>
  );
}

/* ==========================================================================
   Reusable Setting Sections
   ========================================================================== */

function PaletteSection({
  palette,
  onPaletteChange,
}: Pick<SettingsSharedProps, "palette" | "onPaletteChange">) {
  const paletteLabelId = useId();
  return (
    <div className="settings-section-stack">
      <div>
        <span className="field-label" id={paletteLabelId}>
          主題配色方案
        </span>
        <div className="palette-grid grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-labelledby={paletteLabelId}>
          {PALETTE_PRESETS.map((preset) => {
            const active = palette === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className="palette-card"
                aria-pressed={active}
                onClick={() => onPaletteChange(preset.id)}
              >
                <span className="palette-card-top">
                  <span className="palette-name">
                    {active && <span aria-hidden="true">✓</span>}
                    {preset.name}
                  </span>
                  <span className="palette-swatches" aria-hidden="true">
                    {preset.swatches.map((hex, index) => (
                      <span
                        key={index}
                        className="palette-swatch-dot"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </span>
                <span className="palette-desc">{preset.description}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EffectsSection({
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
        <div className="fx-grid grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-labelledby={fxLabelId}>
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

function BackupSection({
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
   STYLE 1 (Dev): Embedded Tabbed Control Dock
   ========================================================================== */

export function SettingsDockPanel(props: SettingsSharedProps) {
  const [activeTab, setActiveTab] = useState<DockTabId>("effects");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const tabs: Array<{ id: DockTabId; label: string }> = props.showPaletteControls
    ? [
        { id: "effects", label: "特效與節奏" },
        { id: "palette", label: "配色方案" },
        { id: "backup", label: "匯入備份" },
      ]
    : [
        { id: "effects", label: "特效與節奏" },
        { id: "backup", label: "匯入備份" },
      ];
  const ids = tabs.map((t) => t.id);

  return (
    <section className="panel settings-dock" aria-label="設定控制台">
      <div className="settings-dock-header">
        <h2>設定控制台</h2>
      </div>

      <div className="dock-tablist" role="tablist" aria-label="設定分類">
        {tabs.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`${baseId}-${tab.id}`}
              type="button"
              role="tab"
              className="dock-tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) =>
                handleTablistArrowKey(e, ids, activeTab, setActiveTab, tabRefs)
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        aria-labelledby={`${baseId}-${activeTab}`}
        className="dock-tabpanel reveal-ltr"
        key={activeTab}
      >
        {activeTab === "effects" && (
          <EffectsSection
            duration={props.data.settings.duration}
            effectStyle={props.effectStyle}
            soundEnabled={props.soundEnabled}
            spinning={props.spinning}
            onDurationChange={props.onDurationChange}
            onEffectStyleChange={props.onEffectStyleChange}
            onPreviewFx={props.onPreviewFx}
            onSoundEnabledChange={props.onSoundEnabledChange}
          />
        )}
        {activeTab === "palette" && props.showPaletteControls && (
          <PaletteSection
            palette={props.palette}
            onPaletteChange={props.onPaletteChange}
          />
        )}
        {activeTab === "backup" && (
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
        )}
      </div>
    </section>
  );
}

/* ==========================================================================
   Slide-Over Modal <dialog> Settings Drawer (Production default & Dev style)
   ========================================================================== */

export function SettingsDrawer({
  open,
  layout,
  onLayoutChange,
  onClose,
  showLayoutSwitcher = false,
  ...props
}: SettingsSharedProps & {
  open: boolean;
  layout?: SettingsLayoutId;
  onLayoutChange?: (next: SettingsLayoutId) => void;
  onClose: () => void;
  showLayoutSwitcher?: boolean;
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

        {showLayoutSwitcher && layout && onLayoutChange && (
          <div className="settings-drawer-switcher">
            <SettingsStyleBar
              layout={layout}
              onLayoutChange={(next) => {
                if (next !== "drawer") {
                  onClose();
                }
                onLayoutChange(next);
              }}
              compact
            />
          </div>
        )}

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

          {props.showPaletteControls && (
            <section className="drawer-card">
              <h3>配色主題</h3>
              <PaletteSection
                palette={props.palette}
                onPaletteChange={props.onPaletteChange}
              />
            </section>
          )}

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

/* ==========================================================================
   Floating Studio Command Bar (Dev mode default)
   ========================================================================== */

export function SettingsFloatingBar(props: SettingsSharedProps) {
  const [openSheet, setOpenSheet] = useState<FloatingSheetId>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openSheet) return;
    const onPointerDown = (event: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenSheet(null);
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenSheet(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openSheet]);

  const activeFxName =
    EFFECT_STYLE_PRESETS.find((e) => e.id === props.effectStyle)?.name ?? "星火盛典";

  return (
    <div ref={barRef} className="floating-dock-anchor" aria-label="快捷設定工作列">
      {openSheet && (
        <div
          className="floating-sheet reveal-ltr"
          key={openSheet}
          role="region"
          aria-label={openSheet === "effects" ? "特效與節奏設定" : "匯入與備份設定"}
        >
          <div className="floating-sheet-header">
            <strong>{openSheet === "effects" ? "特效與轉動節奏" : "匯入與備份"}</strong>
            <button
              type="button"
              className="floating-sheet-close"
              aria-label="收起設定面板"
              onClick={() => setOpenSheet(null)}
            >
              ×
            </button>
          </div>
          {openSheet === "effects" ? (
            <EffectsSection
              duration={props.data.settings.duration}
              effectStyle={props.effectStyle}
              soundEnabled={props.soundEnabled}
              spinning={props.spinning}
              onDurationChange={props.onDurationChange}
              onEffectStyleChange={props.onEffectStyleChange}
              onPreviewFx={props.onPreviewFx}
              onSoundEnabledChange={props.onSoundEnabledChange}
            />
          ) : (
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
          )}
        </div>
      )}

      <div className="floating-bar">
        {props.showPaletteControls && (
          <>
            <div className="floating-palettes" role="group" aria-label="快速切換配色">
              {PALETTE_PRESETS.map((preset) => {
                const active = props.palette === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className="floating-swatch-btn"
                    aria-label={`切換為${preset.name}配色`}
                    aria-pressed={active}
                    title={preset.name}
                    onClick={() => props.onPaletteChange(preset.id)}
                  >
                    <span
                      className="floating-swatch-core"
                      style={{ backgroundColor: preset.swatches[0] }}
                    />
                  </button>
                );
              })}
            </div>
            <span className="floating-sep" aria-hidden="true" />
          </>
        )}

        <button
          type="button"
          className="floating-chip-btn"
          aria-expanded={openSheet === "effects"}
          onClick={() => setOpenSheet((prev) => (prev === "effects" ? null : "effects"))}
        >
          特效：{activeFxName} · {props.data.settings.duration}s
        </button>

        <button
          type="button"
          className="floating-chip-btn"
          aria-pressed={props.soundEnabled}
          onClick={() => props.onSoundEnabledChange(!props.soundEnabled)}
        >
          {props.soundEnabled ? "音效：開" : "音效：關"}
        </button>

        <button
          type="button"
          className="floating-chip-btn"
          aria-expanded={openSheet === "backup"}
          onClick={() => setOpenSheet((prev) => (prev === "backup" ? null : "backup"))}
        >
          備份
        </button>
      </div>
    </div>
  );
}
