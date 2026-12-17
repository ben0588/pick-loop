"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "../components/BrandLogo";
import { ConfirmDialog } from "../components/ConfirmDialog";
import {
  SettingsDrawer,
  type SettingsSharedProps,
} from "../components/SettingsExperience";
import { ShowcaseDrawer } from "../components/ShowcaseDrawer";
import { TurntableStage } from "../components/TurntableStage";
import { UndoToast } from "../components/UndoToast";
import { WheelEditor } from "../components/WheelEditor";
import { WheelSidebar } from "../components/WheelSidebar";
import { type Data, type Option, makeWheel } from "../lib/data";
import {
  AUTHOR_GITHUB_URL,
  AUTHOR_HANDLE,
  SEO_FAQ_ITEMS,
} from "../lib/seo";
import {
  COLOR_SCHEME_STORAGE_KEY,
  DEFAULT_COLOR_SCHEME,
  DEFAULT_EFFECT_STYLE,
  DEFAULT_THEME_EDITION,
  EFFECT_STYLE_STORAGE_KEY,
  SETTINGS_LAYOUT_STORAGE_KEY,
  SIDEBAR_COLLAPSED_STORAGE_KEY,
  SOUND_ENABLED_STORAGE_KEY,
  THEME_EDITION_STORAGE_KEY,
  type ColorSchemePreference,
  type EffectStyleId,
  type SettingsLayoutId,
  type ThemeEditionId,
  applyColorSchemeToDocument,
  applyThemeEditionToDocument,
  getThemeEditionForColorScheme,
  getThemeEditionPreset,
  readColorSchemePreference,
  readEffectStylePreference,
  readSettingsLayoutPreference,
  readSidebarCollapsed,
  readSoundEnabledPreference,
  readThemeEditionPreference,
  writeColorSchemePreference,
  writeEffectStylePreference,
  writeSettingsLayoutPreference,
  writeSidebarCollapsed,
  writeSoundEnabledPreference,
  writeThemeEditionPreference,
} from "../lib/preferences";
import { readRawData } from "../lib/storage";
import { usePickLoopStorage } from "../lib/use-pickloop-store";
import {
  type ImportMode,
  type ParsedImport,
  addOptionsToActiveWheel,
  addWheelToData,
  applyImportToData,
  deleteActiveWheel,
  deleteOption,
  duplicateActiveWheel,
  getActiveWheel,
  renameActiveWheel,
  renameOption,
  setAllOptionsEnabled,
  setSpinDuration,
  toggleOptionEnabled,
} from "../lib/wheel-domain";

// Compile-time constant: active automatically in `next dev` (or explicit NEXT_PUBLIC_DEV_TOOLS=1),
// and 100% tree-shaken out of production builds when unset.
const IS_DEV_TOOLS_ENABLED =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1";

function DevBarSkeleton() {
  return (
    <div
      className="style-switcher-bar skeleton dev-bar-skeleton"
      aria-busy="true"
      aria-hidden="true"
      inert
    >
      <div className="style-switcher-head">
        <span className="sk-block sk-h-sm sk-w-28" />
        <div className="flex gap-1.5 flex-1">
          <span className="sk-block sk-h-lg sk-w-24" />
          <span className="sk-block sk-h-lg sk-w-24" />
          <span className="sk-block sk-h-lg sk-w-24" />
        </div>
      </div>
      <span className="sk-block sk-h-sm sk-w-60" />
    </div>
  );
}

const DevEditionTabBar =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1"
    ? dynamic(() => import("../components/dev/DevWorkbench").then((m) => m.DevEditionTabBar), {
        ssr: false,
        loading: () => <DevBarSkeleton />,
      })
    : null;

const DevStyleSwitcherBar =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1"
    ? dynamic(
        () => import("../components/dev/DevWorkbench").then((m) => m.DevStyleSwitcherBar),
        { ssr: false, loading: () => <DevBarSkeleton /> }
      )
    : null;

const DevEffectsSection =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1"
    ? dynamic(() => import("../components/dev/DevWorkbench").then((m) => m.DevEffectsSection), {
        ssr: false,
      })
    : null;

const DevEditionSection =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1"
    ? dynamic(() => import("../components/dev/DevWorkbench").then((m) => m.DevEditionSection), {
        ssr: false,
      })
    : null;

const DevSettingsDockPanel =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1"
    ? dynamic(
        () => import("../components/dev/DevWorkbench").then((m) => m.DevSettingsDockPanel),
        { ssr: false }
      )
    : null;

const DevSettingsFloatingBar =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1"
    ? dynamic(
        () => import("../components/dev/DevWorkbench").then((m) => m.DevSettingsFloatingBar),
        { ssr: false }
      )
    : null;

type PendingConfirm =
  | { kind: "delete-wheel"; wheelName: string }
  | { kind: "unblock-storage" }
  | null;

type UndoSnapshot = {
  id: number;
  label: string;
  previousData: Data;
};

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Home() {
  const [message, setMessage] = useState("");
  const [single, setSingle] = useState("");
  const [bulk, setBulk] = useState("");
  const [separated, setSeparated] = useState(false);
  const [dedupe, setDedupe] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState("");
  const [resultId, setResultId] = useState("");
  const [importMode, setImportMode] = useState<ImportMode>("new");
  const [pendingImport, setPendingImport] = useState<ParsedImport | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);

  // Undo toast snapshot state
  const undoIdRef = useRef(0);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);

  // UI preferences (default light, default craft-studio)
  const [colorScheme, setColorScheme] = useState<ColorSchemePreference>(DEFAULT_COLOR_SCHEME);
  const [themeEdition, setThemeEdition] = useState<ThemeEditionId>(DEFAULT_THEME_EDITION);
  const [effectStyle, setEffectStyle] = useState<EffectStyleId>(DEFAULT_EFFECT_STYLE);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [settingsLayout, setSettingsLayout] = useState<SettingsLayoutId>(
    IS_DEV_TOOLS_ENABLED ? "floating" : "drawer"
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fxPreviewNonce, setFxPreviewNonce] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarReady, setSidebarReady] = useState(false);
  const [motionReady, setMotionReady] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(true);
  const [loadingStatusText, setLoadingStatusText] = useState("");

  // Stageshow interactive demo controls (lazy-mounted once opened so close animates smoothly)
  const [showDemo, setShowDemo] = useState(false);
  const [demoMounted, setDemoMounted] = useState(false);
  const [demoRun, setDemoRun] = useState(0);
  const [demoThemeOverride, setDemoThemeOverride] = useState<"light" | "dark" | null>(null);
  const [faqOpen, setFaqOpen] = useState(false);

  const handleRecoveryWarning = useCallback((warning: string) => {
    setMessage(warning);
  }, []);

  const {
    data,
    hydrated,
    setData,
    saveStatus,
    saveState,
    storageBlocked,
    unblockStorage,
  } = usePickLoopStorage(handleRecoveryWarning);

  // Pre-mounted status region announces loading only if hydration takes noticeable time
  useEffect(() => {
    if (hydrated) {
      setLoadingStatusText("");
      return;
    }
    const timer = window.setTimeout(() => setLoadingStatusText("正在載入轉盤資料…"), 120);
    return () => window.clearTimeout(timer);
  }, [hydrated]);

  // Load persisted UI preferences & keep cross-tab changes in sync (no OS theme detection)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const initialScheme = readColorSchemePreference();
    const initialEdition = IS_DEV_TOOLS_ENABLED
      ? readThemeEditionPreference()
      : getThemeEditionForColorScheme(initialScheme);
    const initialEffectStyle = IS_DEV_TOOLS_ENABLED
      ? readEffectStylePreference()
      : DEFAULT_EFFECT_STYLE;
    const initialSoundEnabled = readSoundEnabledPreference();
    const initialLayout: SettingsLayoutId = IS_DEV_TOOLS_ENABLED
      ? readSettingsLayoutPreference()
      : "drawer";
    const desktopMql = window.matchMedia("(min-width: 1024px)");
    const initialCollapsed = desktopMql.matches ? readSidebarCollapsed() : true;

    setColorScheme(initialScheme);
    setThemeEdition(initialEdition);
    setEffectStyle(initialEffectStyle);
    setSoundEnabled(initialSoundEnabled);
    setSettingsLayout(initialLayout);
    setIsDesktopViewport(desktopMql.matches);
    setSidebarCollapsed(initialCollapsed);
    setSidebarReady(true);
    delete document.documentElement.dataset.sidebarCollapsed;
    applyColorSchemeToDocument(initialScheme);
    applyThemeEditionToDocument(initialEdition);

    // Enable symmetrical collapse transitions only after initial paint settles (zero load flash)
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setMotionReady(true));
    });

    const onDesktopChange = (event: MediaQueryListEvent) => {
      setIsDesktopViewport(event.matches);
      setSidebarCollapsed(event.matches ? readSidebarCollapsed() : true);
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === COLOR_SCHEME_STORAGE_KEY || event.key === null) {
        const nextScheme = readColorSchemePreference();
        setColorScheme(nextScheme);
        applyColorSchemeToDocument(nextScheme);
        if (!IS_DEV_TOOLS_ENABLED) {
          const nextEdition = getThemeEditionForColorScheme(nextScheme);
          setThemeEdition(nextEdition);
          applyThemeEditionToDocument(nextEdition);
        }
      }
      if (
        IS_DEV_TOOLS_ENABLED &&
        (event.key === THEME_EDITION_STORAGE_KEY || event.key === null)
      ) {
        const nextEdition = readThemeEditionPreference();
        setThemeEdition(nextEdition);
        applyThemeEditionToDocument(nextEdition);
      }
      if (event.key === EFFECT_STYLE_STORAGE_KEY || event.key === null) {
        setEffectStyle(readEffectStylePreference());
      }
      if (event.key === SOUND_ENABLED_STORAGE_KEY || event.key === null) {
        setSoundEnabled(readSoundEnabledPreference());
      }
      if (
        IS_DEV_TOOLS_ENABLED &&
        (event.key === SETTINGS_LAYOUT_STORAGE_KEY || event.key === null)
      ) {
        setSettingsLayout(readSettingsLayoutPreference());
      }
      if (event.key === SIDEBAR_COLLAPSED_STORAGE_KEY || event.key === null) {
        if (desktopMql.matches) {
          setSidebarCollapsed(readSidebarCollapsed());
        }
      }
    };

    desktopMql.addEventListener("change", onDesktopChange);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      desktopMql.removeEventListener("change", onDesktopChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Dismiss notice banner or undo toast on Escape when no modal dialog is open
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pendingConfirm && !drawerOpen) {
        if (undoSnapshot) setUndoSnapshot(null);
        if (message) setMessage("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, message, pendingConfirm, undoSnapshot]);

  const demoTheme = demoThemeOverride ?? colorScheme;

  const handleToggleColorScheme = () => {
    const next: ColorSchemePreference = colorScheme === "light" ? "dark" : "light";
    setColorScheme(next);
    writeColorSchemePreference(next);
    applyColorSchemeToDocument(next);
    if (!IS_DEV_TOOLS_ENABLED) {
      const nextEdition = getThemeEditionForColorScheme(next);
      setThemeEdition(nextEdition);
      applyThemeEditionToDocument(nextEdition);
    }
    setDemoThemeOverride(null);
  };

  const handleThemeEditionChange = (next: ThemeEditionId) => {
    if (!IS_DEV_TOOLS_ENABLED) return;
    const preset = getThemeEditionPreset(next);
    setThemeEdition(next);
    writeThemeEditionPreference(next);
    applyThemeEditionToDocument(next);
    // Sync each edition's signature celebration FX & spin pacing when previewing versions
    setEffectStyle(preset.defaultEffectStyle);
    writeEffectStylePreference(preset.defaultEffectStyle);
    setData((d) => (d ? setSpinDuration(d, preset.spinProfile.defaultDurationSeconds) : d));
  };

  const handleEffectStyleChange = (next: EffectStyleId) => {
    setEffectStyle(next);
    writeEffectStylePreference(next);
  };

  const handleSoundEnabledChange = (next: boolean) => {
    setSoundEnabled(next);
    writeSoundEnabledPreference(next);
  };

  const handleSettingsLayoutChange = (next: SettingsLayoutId) => {
    if (!IS_DEV_TOOLS_ENABLED) return;
    setSettingsLayout(next);
    writeSettingsLayoutPreference(next);
    setDrawerOpen(next === "drawer");
  };

  const handlePreviewFx = () => {
    setFxPreviewNonce((n) => n + 1);
  };

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (isDesktopViewport) {
        writeSidebarCollapsed(next);
      }
      return next;
    });
  };

  const handleExpandSidebar = () => {
    setSidebarCollapsed(false);
    if (isDesktopViewport) {
      writeSidebarCollapsed(false);
    }
  };

  const handleToggleDemo = () => {
    setShowDemo((prev) => {
      const next = !prev;
      if (next) setDemoMounted(true);
      return next;
    });
  };

  const queueUndo = (label: string, previousData: Data) => {
    undoIdRef.current += 1;
    setUndoSnapshot({
      id: undoIdRef.current,
      label,
      previousData,
    });
  };

  const wheel = getActiveWheel(data);
  const enabled = wheel?.options.filter((o) => o.enabled) ?? [];

  const clearResult = () => {
    setResult("");
    setResultId("");
  };

  const resetEditorTransient = () => {
    clearResult();
    setPage(0);
    setSearchQuery("");
    setBulk("");
    setSingle("");
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    setData(undoSnapshot.previousData);
    clearResult();
    setUndoSnapshot(null);
    setMessage("已復原剛才的操作。");
  };

  const handleSelectWheel = (id: string) => {
    setData((d) => (d ? { ...d, activeId: id } : d));
    resetEditorTransient();
  };

  const handleAddWheel = () => {
    const outcome = addWheelToData(data, makeWheel());
    if (!outcome.ok) {
      setMessage(outcome.error);
      return;
    }
    setData(outcome.data);
    resetEditorTransient();
  };

  const handleDuplicateWheel = () => {
    const outcome = duplicateActiveWheel(data);
    if (!outcome.ok) {
      setMessage(outcome.error);
      return;
    }
    setData(outcome.data);
    resetEditorTransient();
  };

  const handleDeleteWheelConfirmed = () => {
    const deletedName = wheel?.name || "轉盤";
    const snapshot = data;
    const next = deleteActiveWheel(data);
    setData(next);
    resetEditorTransient();
    setMessage("");
    queueUndo(`已刪除轉盤「${deletedName}」。`, snapshot);
  };

  const handleAddNames = (names: string[]): boolean => {
    const outcome = addOptionsToActiveWheel(data, names, dedupe);
    if (!outcome.ok) {
      setMessage(outcome.error);
      return false;
    }
    clearResult();
    setData(outcome.data);
    setMessage("");
    return true;
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    const outcome = applyImportToData(data, pendingImport, importMode, { dedupe });
    if (!outcome.ok) {
      setMessage(outcome.error);
      return;
    }
    setData(outcome.data);
    if (importMode === "new") {
      resetEditorTransient();
    } else {
      clearResult();
    }
    setPendingImport(null);
    setMessage("匯入完成。");
  };

  const handleSpinStart = () => {
    setSpinning(true);
    clearResult();
  };

  const handleSpinFinish = (winner: Option) => {
    setResult(winner.name);
    setResultId(winner.id);
  };

  const handleSpinEnd = () => {
    setSpinning(false);
  };

  const handleDisableResult = (optionId: string, optionName: string) => {
    const snapshot = data;
    clearResult();
    setData(toggleOptionEnabled(data, optionId, false));
    setMessage("");
    queueUndo(`已暫時停用「${optionName}」。`, snapshot);
  };

  const confirmDialogConfig =
    pendingConfirm?.kind === "delete-wheel"
      ? {
          open: true,
          title: `刪除「${pendingConfirm.wheelName}」？`,
          description: "刪除後仍可於 3 秒內點選復原；若未復原，轉盤內的所有選項將一併移除。",
          confirmLabel: "確認刪除",
          tone: "danger" as const,
          onConfirm: () => {
            setPendingConfirm(null);
            handleDeleteWheelConfirmed();
          },
        }
      : pendingConfirm?.kind === "unblock-storage"
      ? {
          open: true,
          title: "確定要啟用自動儲存？",
          description: "啟用儲存會以目前畫面上的資料覆蓋原有的瀏覽器儲存內容，建議先下載原始資料備份。",
          confirmLabel: "覆蓋並啟用儲存",
          tone: "danger" as const,
          onConfirm: () => {
            setPendingConfirm(null);
            unblockStorage();
            setMessage("已恢復自動儲存。");
          },
        }
      : {
          open: false,
          title: "",
          description: "",
          confirmLabel: "確認",
          tone: "default" as const,
          onConfirm: () => setPendingConfirm(null),
        };

  const effectiveLayout: SettingsLayoutId = IS_DEV_TOOLS_ENABLED ? settingsLayout : "drawer";
  const effectiveThemeEdition: ThemeEditionId = IS_DEV_TOOLS_ENABLED
    ? themeEdition
    : getThemeEditionForColorScheme(colorScheme);
  const effectiveEffectStyle: EffectStyleId = IS_DEV_TOOLS_ENABLED
    ? effectStyle
    : DEFAULT_EFFECT_STYLE;
  const effectiveDuration = IS_DEV_TOOLS_ENABLED ? data.settings.duration : 5;
  const activeEditionColor = getThemeEditionPreset(effectiveThemeEdition).swatches[0];

  const sharedSettingsProps: SettingsSharedProps = {
    data,
    wheel,
    separated,
    dedupe,
    importMode,
    pendingImport,
    themeEdition: effectiveThemeEdition,
    effectStyle,
    soundEnabled,
    spinning,
    onThemeEditionChange: handleThemeEditionChange,
    onEffectStyleChange: handleEffectStyleChange,
    onPreviewFx: handlePreviewFx,
    onSoundEnabledChange: handleSoundEnabledChange,
    onImportModeChange: setImportMode,
    onPendingImportChange: setPendingImport,
    onConfirmImport: handleConfirmImport,
    onDurationChange: (duration) =>
      setData((d) => (d ? setSpinDuration(d, duration) : d)),
    onDownload: download,
    onMessage: setMessage,
  };

  return (
    <div
      className="app-shell"
      data-settings-layout={effectiveLayout}
      data-motion-ready={motionReady || undefined}
    >
      <p className="sr-only-live" role="status">
        {loadingStatusText}
      </p>
      <div className="app-frame mx-auto max-w-[1440px] px-3.5 pt-3 pb-8 sm:px-6 sm:pt-4 sm:pb-10 lg:px-8 lg:pt-4">
        <header className="app-header flex items-center justify-between flex-wrap gap-3 pb-3 sm:pb-3.5 mb-4">
        <a href="#turntable-heading" className="skip-link visually-hidden">
          跳至主要轉盤
        </a>
        <div className="brand-group flex items-center gap-3">
          <BrandLogo />
          <div>
            <a className="brand text-xl sm:text-[22px]" href="/">
              轉轉樂<span>PickLoop</span>
            </a>
            <p className="brand-subtitle hidden sm:block">選不出來，就轉一下。</p>
          </div>
        </div>
        <div className="header-controls flex items-center gap-2 flex-wrap">
          <button
            type="button"
            className="header-pill-btn"
            aria-expanded={!sidebarCollapsed}
            aria-controls="workspace-editor"
            onClick={handleToggleSidebar}
          >
            <svg
              className="btn-icon"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
              <path d="M8 3.5v13" />
            </svg>
            <span className="lg:hidden">{sidebarCollapsed ? "編輯選項" : "收起編輯"}</span>
            <span className="hidden lg:inline">{sidebarCollapsed ? "展開編輯欄" : "專注模式"}</span>
          </button>

          <button
            type="button"
            className="header-pill-btn"
            aria-expanded={showDemo}
            onClick={handleToggleDemo}
          >
            <span className="demo-dot" aria-hidden="true" />
            <span className="hidden sm:inline">{showDemo ? "收起操作示範" : "互動操作示範"}</span>
            <span className="sm:hidden">{showDemo ? "收起示範" : "示範"}</span>
          </button>

          {effectiveLayout === "drawer" && (
            <button
              type="button"
              className="header-pill-btn header-settings-btn"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              {IS_DEV_TOOLS_ENABLED ? (
                <span
                  className="header-palette-dot"
                  style={{ backgroundColor: activeEditionColor }}
                  aria-hidden="true"
                />
              ) : (
                <svg
                  className="btn-icon"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="2.6" />
                  <path
                    d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M15.1 4.9l-1.4 1.4M6.3 13.7l-1.4 1.4"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              <span>設定</span>
            </button>
          )}

          <button
            type="button"
            className="header-pill-btn theme-toggle-btn"
            aria-label={colorScheme === "light" ? "切換至深色模式" : "切換至淺色模式"}
            aria-pressed={colorScheme === "dark"}
            onClick={handleToggleColorScheme}
          >
            {colorScheme === "light" ? (
              <svg className="btn-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <circle cx="10" cy="10" r="3.5" />
                <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" strokeLinecap="round" />
              </svg>
            ) : (
              <svg className="btn-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="M15.6 12.8A6.5 6.5 0 0 1 7.2 4.4a6.5 6.5 0 1 0 8.4 8.4Z" strokeLinejoin="round" />
              </svg>
            )}
            <span className="hidden sm:inline">{colorScheme === "light" ? "淺色" : "深色"}</span>
          </button>
        </div>
      </header>

      <main id="main-content">
        {IS_DEV_TOOLS_ENABLED && DevEditionTabBar && DevStyleSwitcherBar && (
          <div className="preview-switchers-stack grid grid-cols-1 gap-2.5 mb-4">
            <DevEditionTabBar
              themeEdition={effectiveThemeEdition}
              spinning={spinning}
              onThemeEditionChange={handleThemeEditionChange}
              onPreviewFx={handlePreviewFx}
            />
            <DevStyleSwitcherBar
              layout={settingsLayout}
              onLayoutChange={handleSettingsLayoutChange}
            />
          </div>
        )}

        <ShowcaseDrawer
          open={showDemo}
          mounted={demoMounted}
          theme={demoTheme}
          runKey={demoRun}
          onToggleTheme={() =>
            setDemoThemeOverride(demoTheme === "light" ? "dark" : "light")
          }
          onReplay={() => setDemoRun((n) => n + 1)}
        />

        {saveState === "error" && !storageBlocked && (
          <div className="notice" role="alert">
            <span>⚠ {saveStatus}</span>
          </div>
        )}

        {storageBlocked && (
          <div className="notice" role="alert">
            <p>⚠ 舊資料受保護，自動儲存已暫停。</p>
            <button
              type="button"
              onClick={() => {
                try {
                  download(
                    "pickloop-recovery.txt",
                    readRawData(),
                    "text/plain;charset=utf-8"
                  );
                } catch {
                  setMessage("瀏覽器禁止存取儲存空間。");
                }
              }}
            >
              下載原始資料
            </button>
            <button
              type="button"
              onClick={() => setPendingConfirm({ kind: "unblock-storage" })}
            >
              啟用儲存
            </button>
          </div>
        )}

        {message && (
          <div className="notice" role="status" aria-live="polite">
            <span>{message}</span>
            <button
              type="button"
              aria-label="關閉訊息"
              onClick={() => setMessage("")}
            >
              ×
            </button>
          </div>
        )}

        <div
          className="workspace skeleton grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] gap-4 lg:gap-6 items-start"
          data-sidebar-collapsed={sidebarCollapsed || undefined}
          data-sidebar-ready={sidebarReady || undefined}
          aria-busy={!hydrated || undefined}
          inert={!hydrated || undefined}
        >
          <div
            id="workspace-editor"
            className="editor-pane"
            inert={sidebarCollapsed || undefined}
            aria-hidden={sidebarCollapsed || undefined}
          >
            <div className="editor-pane-inner">
              <fieldset className="editor" disabled={spinning}>
              <WheelSidebar
                wheels={data.wheels}
                activeId={data.activeId}
                onSelectWheel={handleSelectWheel}
                onAddWheel={handleAddWheel}
              />

              {wheel && (
                <WheelEditor
                  wheel={wheel}
                  single={single}
                  bulk={bulk}
                  separated={separated}
                  dedupe={dedupe}
                  searchQuery={searchQuery}
                  page={page}
                  onSingleChange={setSingle}
                  onBulkChange={setBulk}
                  onSeparatedChange={setSeparated}
                  onDedupeChange={setDedupe}
                  onSearchQueryChange={setSearchQuery}
                  onPageChange={setPage}
                  onDuplicateWheel={handleDuplicateWheel}
                  onRequestDeleteWheel={() =>
                    setPendingConfirm({
                      kind: "delete-wheel",
                      wheelName: wheel.name,
                    })
                  }
                  onRenameWheel={(name, normalize) => {
                    clearResult();
                    setData((d) =>
                      d ? renameActiveWheel(d, name, normalize) : d
                    );
                  }}
                  onAddNames={handleAddNames}
                  onSetAllEnabled={(nextEnabled) => {
                    const snapshot = data;
                    const total = wheel.options.length;
                    clearResult();
                    setData(setAllOptionsEnabled(data, nextEnabled));
                    if (!nextEnabled && total > 0) {
                      setMessage("");
                      queueUndo(`已停用全部 ${total} 個選項。`, snapshot);
                    }
                  }}
                  onToggleOption={(optionId) => {
                    clearResult();
                    setData((d) => (d ? toggleOptionEnabled(d, optionId) : d));
                  }}
                  onRenameOption={(optionId, name, normalize) => {
                    clearResult();
                    setData((d) =>
                      d ? renameOption(d, optionId, name, normalize) : d
                    );
                  }}
                  onDeleteOption={(optionId, remainingFilteredCount) => {
                    const removed = wheel.options.find((o) => o.id === optionId);
                    const snapshot = data;
                    clearResult();
                    setData(deleteOption(data, optionId));
                    if (page > 0 && remainingFilteredCount <= page * 50) {
                      setPage(page - 1);
                    }
                    if (removed) {
                      setMessage("");
                      queueUndo(`已刪除選項「${removed.name}」。`, snapshot);
                    }
                  }}
                />
              )}

              {IS_DEV_TOOLS_ENABLED &&
                effectiveLayout === "dock" &&
                DevSettingsDockPanel && (
                  <DevSettingsDockPanel {...sharedSettingsProps} />
                )}
              </fieldset>
            </div>
          </div>

          <TurntableStage
            wheel={wheel}
            enabled={enabled}
            durationSeconds={effectiveDuration}
            themeEdition={effectiveThemeEdition}
            effectStyle={effectiveEffectStyle}
            soundEnabled={soundEnabled}
            fxPreviewNonce={fxPreviewNonce}
            spinning={spinning}
            result={result}
            resultId={resultId}
            shortcutBlocked={Boolean(pendingConfirm) || drawerOpen}
            sidebarCollapsed={sidebarCollapsed}
            onExpandSidebar={handleExpandSidebar}
            onSpinStart={handleSpinStart}
            onSpinFinish={handleSpinFinish}
            onSpinEnd={handleSpinEnd}
            onDisableResult={handleDisableResult}
          />
        </div>

        <section className="seo-faq-shell" aria-label="常見問題與使用說明">
          <button
            type="button"
            className="seo-faq-trigger"
            aria-expanded={faqOpen}
            onClick={() => setFaqOpen((v) => !v)}
          >
            <span>關於 PickLoop 轉轉樂 · 常見問題與公平性說明</span>
            <span className="bulk-chevron" aria-hidden="true">
              ▾
            </span>
          </button>
          <div
            className="collapsible-curtain"
            data-open={faqOpen ? "true" : "false"}
            inert={!faqOpen || undefined}
            aria-hidden={!faqOpen || undefined}
          >
            <div className="collapsible-curtain-inner">
              <dl className="seo-faq-list grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                {SEO_FAQ_ITEMS.map((item) => (
                  <div key={item.question} className="seo-faq-item">
                    <dt>{item.question}</dt>
                    <dd>{item.answer}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>
      </div>

      <footer className="site-footer">
        <div className="site-footer-inner mx-auto max-w-[1440px] px-3.5 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
          <div className="footer-meta-group">
            <span>
              {IS_DEV_TOOLS_ENABLED
                ? "PickLoop 轉轉樂（本地開發模式）"
                : "PickLoop 轉轉樂"}
            </span>
            <span className="footer-sep" aria-hidden="true">
              /
            </span>
            <a
              href={AUTHOR_GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-github-link"
              aria-label={`作者 ${AUTHOR_HANDLE} 的 GitHub 個人主頁（另開新分頁）`}
            >
              <svg
                className="footer-github-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>GitHub @{AUTHOR_HANDLE}</span>
            </a>
          </div>
          <p className="footer-note">資料僅存於本機瀏覽器，可於設定中匯出備份。</p>
        </div>
      </footer>

      {IS_DEV_TOOLS_ENABLED &&
        effectiveLayout === "floating" &&
        DevSettingsFloatingBar && (
          <DevSettingsFloatingBar {...sharedSettingsProps} />
        )}

      {effectiveLayout === "drawer" && (
        <SettingsDrawer
          {...sharedSettingsProps}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          headerSlot={
            IS_DEV_TOOLS_ENABLED && DevStyleSwitcherBar ? (
              <DevStyleSwitcherBar
                layout={settingsLayout}
                onLayoutChange={(next) => {
                  if (next !== "drawer") setDrawerOpen(false);
                  handleSettingsLayoutChange(next);
                }}
                compact
              />
            ) : undefined
          }
          extraSectionSlot={
            IS_DEV_TOOLS_ENABLED && DevEffectsSection && DevEditionSection ? (
              <>
                <section className="drawer-card">
                  <h3>特效與轉動節奏</h3>
                  <DevEffectsSection
                    duration={data.settings.duration}
                    effectStyle={effectStyle}
                    soundEnabled={soundEnabled}
                    spinning={spinning}
                    onDurationChange={(duration) =>
                      setData((d) => (d ? setSpinDuration(d, duration) : d))
                    }
                    onEffectStyleChange={handleEffectStyleChange}
                    onPreviewFx={() => {
                      setDrawerOpen(false);
                      window.setTimeout(() => handlePreviewFx(), 240);
                    }}
                    onSoundEnabledChange={handleSoundEnabledChange}
                  />
                </section>
                <section className="drawer-card">
                  <h3>UI / UX 動畫配色版本</h3>
                  <DevEditionSection
                    themeEdition={effectiveThemeEdition}
                    onThemeEditionChange={handleThemeEditionChange}
                  />
                </section>
              </>
            ) : undefined
          }
        />
      )}

      <UndoToast
        entry={undoSnapshot ? { id: undoSnapshot.id, label: undoSnapshot.label } : null}
        suppressed={Boolean(pendingConfirm) || drawerOpen}
        onUndo={handleUndo}
        onDismiss={() => setUndoSnapshot(null)}
      />

      <ConfirmDialog
        open={confirmDialogConfig.open}
        title={confirmDialogConfig.title}
        description={confirmDialogConfig.description}
        confirmLabel={confirmDialogConfig.confirmLabel}
        tone={confirmDialogConfig.tone}
        onConfirm={confirmDialogConfig.onConfirm}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
