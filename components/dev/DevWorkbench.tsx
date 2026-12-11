"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  EFFECT_STYLE_PRESETS,
  type EffectStyleId,
  PALETTE_PRESETS,
  type PaletteId,
  SETTINGS_LAYOUT_OPTIONS,
  type SettingsLayoutId,
} from "../../lib/preferences";
import {
  BackupSection,
  type SettingsSharedProps,
  SoundToggleRow,
  handleTablistArrowKey,
} from "../SettingsExperience";

const DURATION_OPTIONS = [
  { value: 2, label: "2秒", desc: "極速" },
  { value: 4, label: "4秒", desc: "輕快" },
  { value: 6, label: "6秒", desc: "標準" },
  { value: 8, label: "8秒", desc: "懸念" },
  { value: 12, label: "12秒", desc: "超長" },
] as const;

type DockTabId = "effects" | "palette" | "backup";
type FloatingSheetId = "effects" | "backup" | null;

export function DevEffectsSection({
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

      <SoundToggleRow
        soundEnabled={soundEnabled}
        onSoundEnabledChange={onSoundEnabledChange}
      />
    </div>
  );
}

export function DevStyleSwitcherBar({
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

export function DevPaletteTabBar({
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

export function DevPaletteSection({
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
        <div
          className="palette-grid grid grid-cols-1 sm:grid-cols-2 gap-2"
          role="group"
          aria-labelledby={paletteLabelId}
        >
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

export function DevSettingsDockPanel(props: SettingsSharedProps) {
  const [activeTab, setActiveTab] = useState<DockTabId>("effects");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const tabs: Array<{ id: DockTabId; label: string }> = [
    { id: "effects", label: "特效與節奏" },
    { id: "palette", label: "配色方案" },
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
          <DevEffectsSection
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
        {activeTab === "palette" && (
          <DevPaletteSection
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

export function DevSettingsFloatingBar(props: SettingsSharedProps) {
  const [openSheet, setOpenSheet] = useState<FloatingSheetId>(null);
  const [lastSheet, setLastSheet] = useState<"effects" | "backup">("effects");
  const barRef = useRef<HTMLDivElement>(null);

  const toggleSheet = (target: "effects" | "backup") => {
    setLastSheet(target);
    setOpenSheet((prev) => (prev === target ? null : target));
  };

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
    EFFECT_STYLE_PRESETS.find((e) => e.id === props.effectStyle)?.name ?? "煙火狂想";

  return (
    <div ref={barRef} className="floating-dock-anchor" aria-label="快捷設定工作列">
      <div
        className="collapsible-curtain floating-sheet-curtain"
        data-open={openSheet ? "true" : "false"}
        inert={!openSheet || undefined}
        aria-hidden={!openSheet || undefined}
      >
        <div className="collapsible-curtain-inner">
          <div
            className="floating-sheet"
            role="region"
            aria-label={lastSheet === "effects" ? "特效與節奏設定" : "匯入與備份設定"}
          >
            <div className="floating-sheet-header">
              <strong>{lastSheet === "effects" ? "特效與轉動節奏" : "匯入與備份"}</strong>
              <button
                type="button"
                className="floating-sheet-close"
                aria-label="收起設定面板"
                onClick={() => setOpenSheet(null)}
              >
                ×
              </button>
            </div>
            {lastSheet === "effects" ? (
              <DevEffectsSection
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
        </div>
      </div>

      <div className="floating-bar">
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

        <button
          type="button"
          className="floating-chip-btn"
          aria-expanded={openSheet === "effects"}
          onClick={() => toggleSheet("effects")}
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
          onClick={() => toggleSheet("backup")}
        >
          備份
        </button>
      </div>
    </div>
  );
}
