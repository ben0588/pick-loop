"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  EFFECT_STYLE_PRESETS,
  PALETTE_PRESETS,
  type PaletteId,
  SETTINGS_LAYOUT_OPTIONS,
  type SettingsLayoutId,
} from "../../lib/preferences";
import {
  BackupSection,
  EffectsSection,
  type SettingsSharedProps,
  handleTablistArrowKey,
} from "../SettingsExperience";

type DockTabId = "effects" | "palette" | "backup";
type FloatingSheetId = "effects" | "backup" | null;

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
    EFFECT_STYLE_PRESETS.find((e) => e.id === props.effectStyle)?.name ?? "煙火狂想";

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
