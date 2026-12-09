"use client";

import { type Data, type Wheel, MAX_IMPORT_BYTES } from "../lib/data";
import {
  type ImportMode,
  type ParsedImport,
  parseImportContent,
  serializeAllBackup,
  serializeOptionsTxt,
  serializeWheelBackup,
} from "../lib/wheel-domain";

export type ImportExportPanelProps = {
  data: Data;
  wheel: Wheel | undefined;
  separated: boolean;
  dedupe: boolean;
  importMode: ImportMode;
  pendingImport: ParsedImport | null;
  onImportModeChange: (mode: ImportMode) => void;
  onPendingImportChange: (payload: ParsedImport | null) => void;
  onConfirmImport: () => void;
  onDurationChange: (duration: number) => void;
  onDownload: (fileName: string, content: string, mimeType: string) => void;
  onMessage: (message: string) => void;
};

export function ImportExportPanel({
  data,
  wheel,
  separated,
  dedupe,
  importMode,
  pendingImport,
  onImportModeChange,
  onPendingImportChange,
  onConfirmImport,
  onDurationChange,
  onDownload,
  onMessage,
}: ImportExportPanelProps) {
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
    <details className="panel advanced">
      <summary>匯入、匯出與設定</summary>
      <div className="advanced-content">
        <h3>匯入檔案</h3>
        <label className="field-label" htmlFor="import-mode">
          匯入方式
        </label>
        <select
          id="import-mode"
          value={importMode}
          onChange={(e) => onImportModeChange(e.target.value as ImportMode)}
        >
          <option value="new">建立新轉盤</option>
          <option value="append" disabled={!wheel}>
            加入目前轉盤
          </option>
        </select>

        <label className="file-label">
          選擇 TXT / JSON 檔案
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
              <strong>{pendingImport.fileName}</strong>：{pendingImport.wheels.length}{" "}
              個轉盤、{pendingImport.totalOptions} 個選項
            </p>
            <div className="import-preview-actions">
              <button type="button" onClick={onConfirmImport}>
                確認匯入
              </button>
              <button type="button" onClick={() => onPendingImportChange(null)}>
                取消
              </button>
            </div>
          </div>
        )}

        <h3>匯出備份</h3>
        <div className="export-buttons">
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

        <label className="field-label" htmlFor="duration">
          轉動時間
        </label>
        <select
          id="duration"
          value={data.settings.duration}
          onChange={(e) => onDurationChange(Number(e.target.value))}
        >
          <option value={2}>快速 · 2 秒</option>
          <option value={4}>剛剛好 · 4 秒</option>
          <option value={6}>多期待一下 · 6 秒</option>
        </select>
      </div>
    </details>
  );
}
