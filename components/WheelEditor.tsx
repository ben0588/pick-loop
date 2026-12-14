"use client";

import { useEffect, useId, useRef, useState } from "react";
import { type Wheel, parseText } from "../lib/data";

export type WheelEditorProps = {
  wheel: Wheel;
  single: string;
  bulk: string;
  separated: boolean;
  dedupe: boolean;
  tag: string;
  searchQuery: string;
  page: number;
  onSingleChange: (value: string) => void;
  onBulkChange: (value: string) => void;
  onSeparatedChange: (value: boolean) => void;
  onDedupeChange: (value: boolean) => void;
  onTagChange: (value: string) => void;
  onSearchQueryChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onDuplicateWheel: () => void;
  onRequestDeleteWheel: () => void;
  onRenameWheel: (name: string, normalize?: boolean) => void;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onAddNames: (names: string[]) => boolean;
  onSetAllEnabled: (enabled: boolean) => void;
  onToggleOption: (optionId: string) => void;
  onRenameOption: (optionId: string, name: string, normalize?: boolean) => void;
  onDeleteOption: (optionId: string, remainingFilteredCount: number) => void;
};

export function WheelEditor({
  wheel,
  single,
  bulk,
  separated,
  dedupe,
  tag,
  searchQuery,
  page,
  onSingleChange,
  onBulkChange,
  onSeparatedChange,
  onDedupeChange,
  onTagChange,
  onSearchQueryChange,
  onPageChange,
  onDuplicateWheel,
  onRequestDeleteWheel,
  onRenameWheel,
  onAddTag,
  onRemoveTag,
  onAddNames,
  onSetAllEnabled,
  onToggleOption,
  onRenameOption,
  onDeleteOption,
}: WheelEditorProps) {
  const manageRef = useRef<HTMLDetailsElement>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const bulkPanelId = useId();

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const details = manageRef.current;
      if (details?.open && !details.contains(event.target as Node)) {
        details.open = false;
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && manageRef.current?.open) {
        manageRef.current.open = false;
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const enabledCount = wheel.options.filter((o) => o.enabled).length;
  const preview = parseText(bulk, separated, dedupe);
  const query = searchQuery.trim().toLowerCase();
  const filteredOptions = wheel.options.filter(
    (o) => !query || o.name.toLowerCase().includes(query)
  );
  const totalPages = Math.max(1, Math.ceil(filteredOptions.length / 50));

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>編輯轉盤</h2>
        <details className="manage" ref={manageRef}>
          <summary>管理</summary>
          <div className="manage-actions">
            <button
              type="button"
              onClick={() => {
                onDuplicateWheel();
                if (manageRef.current) manageRef.current.open = false;
              }}
            >
              複製轉盤
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (manageRef.current) manageRef.current.open = false;
                onRequestDeleteWheel();
              }}
            >
              刪除轉盤
            </button>
          </div>
        </details>
      </div>

      <label className="field-label" htmlFor="wheel-name">
        轉盤名稱
      </label>
      <input
        id="wheel-name"
        value={wheel.name}
        maxLength={120}
        onChange={(e) => onRenameWheel(e.target.value, false)}
        onBlur={() => onRenameWheel(wheel.name, true)}
      />

      {!!wheel.tags.length && (
        <div className="tags current-tags">
          {wheel.tags.map((t) => (
            <button
              type="button"
              key={t}
              aria-label={`移除標籤 ${t}`}
              onClick={() => onRemoveTag(t)}
            >
              {t} ×
            </button>
          ))}
        </div>
      )}

      <form
        className="input-row tag-form"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = tag.trim();
          if (trimmed) onAddTag(trimmed);
          onTagChange("");
        }}
      >
        <input
          aria-label="新標籤"
          placeholder="加個標籤，例如：週末"
          value={tag}
          maxLength={40}
          onChange={(e) => onTagChange(e.target.value)}
        />
        <button type="submit" disabled={!tag.trim()}>
          加標籤
        </button>
      </form>

      <div className="divider" />

      <label className="field-label" htmlFor="single-option">
        加入選項
      </label>
      <form
        className="input-row"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = single.trim();
          if (trimmed && onAddNames([trimmed])) {
            onSingleChange("");
          }
        }}
      >
        <input
          id="single-option"
          value={single}
          placeholder="輸入選項，按 Enter 新增"
          onChange={(e) => onSingleChange(e.target.value)}
        />
        <button type="submit" disabled={!single.trim()}>
          新增
        </button>
      </form>

      <div className="bulk" data-open={bulkOpen || undefined}>
        <button
          type="button"
          className="bulk-trigger"
          aria-expanded={bulkOpen}
          aria-controls={bulkPanelId}
          onClick={() => setBulkOpen((v) => !v)}
        >
          <span>一次貼上多個選項</span>
          <span className="bulk-chevron" aria-hidden="true">
            ▾
          </span>
        </button>
        <div
          id={bulkPanelId}
          className="collapsible-curtain"
          data-open={bulkOpen ? "true" : "false"}
          inert={!bulkOpen || undefined}
          aria-hidden={!bulkOpen || undefined}
        >
          <div className="collapsible-curtain-inner">
            <div className="bulk-body">
              <label className="field-label" htmlFor="bulk-options">
                每行一個選項
              </label>
              <textarea
                id="bulk-options"
                rows={5}
                value={bulk}
                onChange={(e) => onBulkChange(e.target.value)}
                placeholder={"散步走走\n看一部電影\n好好休息"}
              />
              <label className="check">
                <input
                  type="checkbox"
                  checked={separated}
                  onChange={(e) => onSeparatedChange(e.target.checked)}
                />
                同時依逗號、頓號、Tab 分隔（也適用 TXT 匯入）
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={dedupe}
                  onChange={(e) => onDedupeChange(e.target.checked)}
                />
                移除重複選項（也適用逐項新增與檔案合併）
              </label>
              <p className="muted">
                空白行會自動略過 · 預覽 {preview.length} 個選項
              </p>
              {!!preview.length && (
                <ol className="preview">
                  {preview.slice(0, 30).map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                  {preview.length > 30 && (
                    <li>其餘 {preview.length - 30} 個選項…</li>
                  )}
                </ol>
              )}
              <button
                type="button"
                disabled={!preview.length}
                onClick={() => {
                  if (onAddNames(preview)) {
                    onBulkChange("");
                  }
                }}
              >
                加入轉盤
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="section-heading options-heading">
        <h2>選項清單</h2>
        <small className="count-pill">
          {enabledCount} / {wheel.options.length} 已啟用
        </small>
      </div>

      {wheel.options.length > 0 && (
        <div className="options-toolbar">
          <div className="options-batch">
            <button
              type="button"
              disabled={enabledCount === wheel.options.length}
              onClick={() => onSetAllEnabled(true)}
            >
              全部啟用
            </button>
            <button
              type="button"
              disabled={enabledCount === 0}
              onClick={() => onSetAllEnabled(false)}
            >
              全部停用
            </button>
          </div>
        </div>
      )}

      {wheel.options.length > 8 && (
        <div className="option-search">
          <input
            type="search"
            aria-label="搜尋選項"
            placeholder="搜尋此轉盤的選項…"
            value={searchQuery}
            onChange={(e) => {
              onSearchQueryChange(e.target.value);
              onPageChange(0);
            }}
          />
        </div>
      )}

      <div className="option-list">
        {filteredOptions.slice(page * 50, page * 50 + 50).map((o, i) => (
          <div className={`option ${!o.enabled ? "off" : ""}`} key={o.id}>
            <span className="option-index" aria-hidden="true">
              {String(page * 50 + i + 1).padStart(2, "0")}
            </span>
            <input
              type="checkbox"
              aria-label={`啟用 ${o.name}`}
              checked={o.enabled}
              onChange={() => onToggleOption(o.id)}
            />
            <input
              aria-label={`選項 ${page * 50 + i + 1}`}
              value={o.name}
              onChange={(e) => onRenameOption(o.id, e.target.value, false)}
              onBlur={() => onRenameOption(o.id, o.name, true)}
            />
            <button
              type="button"
              aria-label={`刪除選項 ${o.name}`}
              onClick={() => onDeleteOption(o.id, filteredOptions.length - 1)}
            >
              ×
            </button>
          </div>
        ))}

        {!wheel.options.length && (
          <p className="muted empty-copy">還沒有選項，先加幾個想法吧。</p>
        )}

        {!!wheel.options.length && !filteredOptions.length && (
          <p className="muted empty-copy">
            找不到符合「{searchQuery}」的選項。
          </p>
        )}
      </div>

      {filteredOptions.length > 50 && (
        <div className="pagination">
          <button
            type="button"
            disabled={!page}
            onClick={() => onPageChange(page - 1)}
          >
            上一頁
          </button>
          <span>
            {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            disabled={(page + 1) * 50 >= filteredOptions.length}
            onClick={() => onPageChange(page + 1)}
          >
            下一頁
          </button>
        </div>
      )}
    </section>
  );
}
