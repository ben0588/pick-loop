"use client";

import { useEffect, useId, useRef } from "react";
import {
  attachDialogLightDismissFallback,
  closeDialogWithExit,
  supportsTopLayerExit,
} from "../lib/dialog-utils";
import { type ImportAnalysis, type ParsedImport } from "../lib/wheel-domain";

export type ImportAnalysisDialogProps = {
  payload: ParsedImport | null;
  analysis: ImportAnalysis | null;
  onChooseAdd: () => void;
  onChooseReplace: () => void;
  onCancel: () => void;
};

const MAX_PREVIEW_NAMES = 4;

export function ImportAnalysisDialog({
  payload,
  analysis,
  onChooseAdd,
  onChooseReplace,
  onCancel,
}: ImportAnalysisDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const callbacksRef = useRef({ onChooseAdd, onChooseReplace, onCancel });
  callbacksRef.current = { onChooseAdd, onChooseReplace, onCancel };

  const open = Boolean(payload && analysis);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.returnValue = "";
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close("");
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const choice = dialog.returnValue;
      dialog.returnValue = "";
      dialog.removeAttribute("data-closing");
      if (choice === "add") {
        callbacksRef.current.onChooseAdd();
      } else if (choice === "replace") {
        callbacksRef.current.onChooseReplace();
      } else {
        callbacksRef.current.onCancel();
      }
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

  const handleAction =
    (value: "cancel" | "add" | "replace") =>
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (!supportsTopLayerExit() && dialogRef.current) {
        event.preventDefault();
        void closeDialogWithExit(dialogRef.current, value);
      }
    };

  const previewNames = analysis?.incomingWheelNames.slice(0, MAX_PREVIEW_NAMES) ?? [];
  const hiddenWheelCount = analysis
    ? Math.max(0, analysis.incomingWheelNames.length - previewNames.length)
    : 0;
  const duplicatePreview = analysis?.duplicateWheelNames.slice(0, 3) ?? [];
  const hiddenDuplicateCount = analysis
    ? Math.max(0, analysis.duplicateWheelNames.length - duplicatePreview.length)
    : 0;

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog import-analysis-dialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="confirm-dialog-body import-analysis-body">
        <div className="option-edit-head">
          <h1 id={titleId}>匯入資料分析</h1>
          <button
            type="button"
            className="option-edit-close"
            aria-label="關閉匯入分析視窗"
            onClick={() => {
              if (dialogRef.current) {
                void closeDialogWithExit(dialogRef.current, "cancel");
              }
            }}
          >
            ×
          </button>
        </div>

        {analysis && (
          <>
            <p id={descId} className="import-analysis-intro">
              已完成檔案 <strong>{analysis.fileName}</strong> 的內容分析，請選擇要將轉盤加入現有清單，或是覆蓋目前所有轉盤。
            </p>

            <div className="import-compare-grid">
              <div className="import-compare-card">
                <span className="import-compare-label">目前轉盤</span>
                <strong>{analysis.currentWheelCount} 個轉盤</strong>
                <span className="muted">共 {analysis.currentTotalOptions.toLocaleString()} 個選項</span>
              </div>
              <div className="import-compare-card is-incoming">
                <span className="import-compare-label">匯入檔案</span>
                <strong>{analysis.incomingWheelCount} 個轉盤</strong>
                <span className="muted">共 {analysis.incomingTotalOptions.toLocaleString()} 個選項</span>
              </div>
            </div>

            {previewNames.length > 0 && (
              <div className="import-wheel-preview">
                <span className="import-compare-label">檔案內含轉盤</span>
                <div className="import-wheel-chips">
                  {previewNames.map((name, index) => (
                    <span className="import-wheel-chip" key={`${name}-${index}`}>
                      {name}
                    </span>
                  ))}
                  {hiddenWheelCount > 0 && (
                    <span className="import-wheel-chip is-more">
                      +{hiddenWheelCount} 個轉盤
                    </span>
                  )}
                </div>
              </div>
            )}

            <div
              className={`import-analysis-note ${
                !analysis.canAdd
                  ? "is-warning"
                  : analysis.duplicateWheelNames.length > 0
                  ? "is-highlight"
                  : ""
              }`}
            >
              {!analysis.canAdd ? (
                <p>
                  <strong>⚠ 無法單純加入：</strong>
                  {analysis.addError} 若需匯入此檔案，請選擇「覆蓋全部轉盤」。
                </p>
              ) : analysis.currentWheelCount === 0 ? (
                <p>
                  目前尚無任何轉盤，匯入後將建立 {analysis.incomingWheelCount} 個轉盤。
                </p>
              ) : analysis.duplicateWheelNames.length > 0 ? (
                <p>
                  偵測到 {analysis.duplicateWheelNames.length} 個與現有清單同名的轉盤（
                  {duplicatePreview.map((n) => `「${n}」`).join("、")}
                  {hiddenDuplicateCount > 0 ? ` 等 ${analysis.duplicateWheelNames.length} 個` : ""}
                  ）。「單純加入」會保留現有資料並新增為獨立轉盤（合計 {analysis.resultingWheelCountIfAdd} 個）；「覆蓋全部轉盤」會取代現有 {analysis.currentWheelCount} 個轉盤。
                </p>
              ) : (
                <p>
                  檔案中 {analysis.incomingWheelCount} 個轉盤皆為全新名稱。「單純加入」將保留原有資料（合計 {analysis.resultingWheelCountIfAdd} 個）；「覆蓋全部轉盤」則會取代目前所有轉盤。
                </p>
              )}
            </div>

            <form method="dialog" className="confirm-dialog-actions import-analysis-actions">
              <button
                type="submit"
                value="cancel"
                autoFocus
                onClick={handleAction("cancel")}
              >
                取消
              </button>
              <button
                type="submit"
                value="replace"
                className={analysis.currentWheelCount > 0 ? "danger-solid" : "primary-solid"}
                onClick={handleAction("replace")}
              >
                覆蓋全部轉盤
              </button>
              <button
                type="submit"
                value="add"
                className="primary-solid"
                disabled={!analysis.canAdd}
                onClick={handleAction("add")}
              >
                單純加入
              </button>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
