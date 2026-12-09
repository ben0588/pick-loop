"use client";

import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ImportExportPanel } from "../components/ImportExportPanel";
import { ShowcaseDrawer } from "../components/ShowcaseDrawer";
import { TurntableStage } from "../components/TurntableStage";
import { WheelEditor } from "../components/WheelEditor";
import { WheelSidebar } from "../components/WheelSidebar";
import { type Option, makeWheel } from "../lib/data";
import { readRawData } from "../lib/storage";
import { usePickLoopStorage } from "../lib/use-pickloop-store";
import {
  type ImportMode,
  type ParsedImport,
  addOptionsToActiveWheel,
  addTagToActiveWheel,
  addWheelToData,
  applyImportToData,
  deleteActiveWheel,
  deleteOption,
  duplicateActiveWheel,
  getActiveWheel,
  getAllTags,
  removeTagFromActiveWheel,
  renameActiveWheel,
  renameOption,
  setAllOptionsEnabled,
  setSpinDuration,
  toggleOptionEnabled,
} from "../lib/wheel-domain";

type PendingConfirm =
  | { kind: "delete-wheel"; wheelName: string }
  | { kind: "unblock-storage" }
  | null;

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
  const [filter, setFilter] = useState("");
  const [single, setSingle] = useState("");
  const [bulk, setBulk] = useState("");
  const [separated, setSeparated] = useState(false);
  const [dedupe, setDedupe] = useState(true);
  const [tag, setTag] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState("");
  const [resultId, setResultId] = useState("");
  const [importMode, setImportMode] = useState<ImportMode>("new");
  const [pendingImport, setPendingImport] = useState<ParsedImport | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);

  // Stageshow interactive demo controls (syncs with system color scheme until overridden)
  const [showDemo, setShowDemo] = useState(false);
  const [demoRun, setDemoRun] = useState(0);
  const [demoThemeOverride, setDemoThemeOverride] = useState<"light" | "dark" | null>(null);
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light");

  const handleRecoveryWarning = useCallback((warning: string) => {
    setMessage(warning);
  }, []);

  const {
    data,
    setData,
    saveStatus,
    saveState,
    storageBlocked,
    unblockStorage,
  } = usePickLoopStorage(handleRecoveryWarning);

  // Track live system color-scheme changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = (matches: boolean) => setSystemTheme(matches ? "dark" : "light");
    sync(mql.matches);
    const onChange = (event: MediaQueryListEvent) => sync(event.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // Dismiss notice banner on Escape when no modal dialog is open
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pendingConfirm && message) {
        setMessage("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [message, pendingConfirm]);

  const demoTheme = demoThemeOverride ?? systemTheme;

  if (!data) {
    return (
      <div className="app-shell">
        <main className="loading" aria-busy="true">
          正在打開轉個念…
        </main>
      </div>
    );
  }

  const wheel = getActiveWheel(data);
  const enabled = wheel?.options.filter((o) => o.enabled) ?? [];
  const tags = getAllTags(data);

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
    setTag("");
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
    setFilter("");
    resetEditorTransient();
  };

  const handleDuplicateWheel = () => {
    const outcome = duplicateActiveWheel(data);
    if (!outcome.ok) {
      setMessage(outcome.error);
      return;
    }
    setData(outcome.data);
    setFilter("");
    resetEditorTransient();
  };

  const handleDeleteWheelConfirmed = () => {
    const next = deleteActiveWheel(data);
    setData(next);
    if (filter && !getAllTags(next).includes(filter)) {
      setFilter("");
    }
    resetEditorTransient();
    setMessage("已刪除轉盤。");
  };

  const handleAddNames = (names: string[]): boolean => {
    const outcome = addOptionsToActiveWheel(data, names, dedupe);
    if (!outcome.ok) {
      setMessage(outcome.error);
      return false;
    }
    clearResult();
    setData(outcome.data);
    setMessage(
      `已新增 ${outcome.addedCount} 個選項${
        outcome.skippedCount > 0 ? "，重複項目已略過" : ""
      }。`
    );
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
      setFilter("");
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
    clearResult();
    setData((d) => (d ? toggleOptionEnabled(d, optionId, false) : d));
    setMessage(`已暫時停用「${optionName}」，下次轉動不再抽中。`);
  };

  const confirmDialogConfig =
    pendingConfirm?.kind === "delete-wheel"
      ? {
          open: true,
          title: `刪除「${pendingConfirm.wheelName}」？`,
          description: "此操作無法復原，轉盤內的所有選項與標籤都將一併移除。",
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

  return (
    <div className="app-shell">
      <header className="app-header">
        <a href="#turntable-heading" className="skip-link visually-hidden">
          跳至主要轉盤
        </a>
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            念
          </div>
          <div>
            <a className="brand" href="/">
              轉個念<span>PickLoop</span>
            </a>
            <p className="brand-subtitle">選不出來，就轉個念。</p>
          </div>
        </div>
        <div className="header-controls">
          <button
            type="button"
            className="demo-toggle-btn"
            aria-expanded={showDemo}
            onClick={() => setShowDemo((v) => !v)}
          >
            <span className="demo-dot" aria-hidden="true" />
            {showDemo ? "收起操作示範" : "互動操作示範"}
          </button>
          <span
            className="save-status"
            data-state={
              saveState === "error"
                ? "error"
                : saveState === "saved"
                ? "saved"
                : "pending"
            }
          >
            <span aria-hidden="true">
              {saveState === "error" ? "⚠" : saveState === "saved" ? "✓" : "⟳"}
            </span>
            {saveStatus}
          </span>
        </div>
      </header>

      <main id="main-content">
        {showDemo && (
          <ShowcaseDrawer
            theme={demoTheme}
            runKey={demoRun}
            onToggleTheme={() =>
              setDemoThemeOverride(demoTheme === "light" ? "dark" : "light")
            }
            onReplay={() => setDemoRun((n) => n + 1)}
          />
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

        <div className="workspace">
          <fieldset className="editor" disabled={spinning}>
            <WheelSidebar
              wheels={data.wheels}
              activeId={data.activeId}
              tags={tags}
              filter={filter}
              onFilterChange={setFilter}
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
                tag={tag}
                searchQuery={searchQuery}
                page={page}
                onSingleChange={setSingle}
                onBulkChange={setBulk}
                onSeparatedChange={setSeparated}
                onDedupeChange={setDedupe}
                onTagChange={setTag}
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
                onAddTag={(newTag) => {
                  clearResult();
                  setData((d) => (d ? addTagToActiveWheel(d, newTag) : d));
                }}
                onRemoveTag={(oldTag) => {
                  clearResult();
                  const next = removeTagFromActiveWheel(data, oldTag);
                  setData(next);
                  if (filter === oldTag && !getAllTags(next).includes(oldTag)) {
                    setFilter("");
                  }
                }}
                onAddNames={handleAddNames}
                onSetAllEnabled={(nextEnabled) => {
                  clearResult();
                  setData((d) =>
                    d ? setAllOptionsEnabled(d, nextEnabled) : d
                  );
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
                  clearResult();
                  setData((d) => (d ? deleteOption(d, optionId) : d));
                  if (page > 0 && remainingFilteredCount <= page * 50) {
                    setPage(page - 1);
                  }
                }}
              />
            )}

            <ImportExportPanel
              data={data}
              wheel={wheel}
              separated={separated}
              dedupe={dedupe}
              importMode={importMode}
              pendingImport={pendingImport}
              onImportModeChange={setImportMode}
              onPendingImportChange={setPendingImport}
              onConfirmImport={handleConfirmImport}
              onDurationChange={(duration) =>
                setData((d) => (d ? setSpinDuration(d, duration) : d))
              }
              onDownload={download}
              onMessage={setMessage}
            />
          </fieldset>

          <TurntableStage
            wheel={wheel}
            enabled={enabled}
            durationSeconds={data.settings.duration}
            spinning={spinning}
            result={result}
            resultId={resultId}
            shortcutBlocked={Boolean(pendingConfirm)}
            onSpinStart={handleSpinStart}
            onSpinFinish={handleSpinFinish}
            onSpinEnd={handleSpinEnd}
            onDisableResult={handleDisableResult}
          />
        </div>
      </main>

      <footer>
        <span>PickLoop · 轉個念</span>
        <span>資料僅存於此瀏覽器，記得定期匯出備份。</span>
      </footer>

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
