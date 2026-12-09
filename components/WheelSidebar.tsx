"use client";

import { type Wheel } from "../lib/data";

export type WheelSidebarProps = {
  wheels: Wheel[];
  activeId: string;
  tags: string[];
  filter: string;
  onFilterChange: (tag: string) => void;
  onSelectWheel: (id: string) => void;
  onAddWheel: () => void;
};

export function WheelSidebar({
  wheels,
  activeId,
  tags,
  filter,
  onFilterChange,
  onSelectWheel,
  onAddWheel,
}: WheelSidebarProps) {
  const visibleWheels = wheels.filter((w) => !filter || w.tags.includes(filter));

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>
          我的轉盤
          <span className="count-pill">{wheels.length}</span>
        </h2>
        <button type="button" onClick={onAddWheel}>
          ＋ 新增
        </button>
      </div>

      {!!tags.length && (
        <div className="tags" role="group" aria-label="依標籤篩選">
          <button
            type="button"
            className={!filter ? "selected" : ""}
            aria-pressed={!filter}
            onClick={() => onFilterChange("")}
          >
            全部
          </button>
          {tags.map((t) => (
            <button
              type="button"
              key={t}
              className={filter === t ? "selected" : ""}
              aria-pressed={filter === t}
              onClick={() => onFilterChange(filter === t ? "" : t)}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <div className="wheel-list">
        {visibleWheels.map((w) => (
          <button
            type="button"
            className={`wheel-item ${w.id === activeId ? "selected" : ""}`}
            key={w.id}
            onClick={() => onSelectWheel(w.id)}
            aria-pressed={w.id === activeId}
          >
            <span className="wheel-item-info">
              <span className="wheel-item-name">{w.name}</span>
              {!!w.tags.length && (
                <span className="wheel-item-tags">#{w.tags.join(" #")}</span>
              )}
            </span>
            <small>{w.options.filter((o) => o.enabled).length} 個選項</small>
          </button>
        ))}

        {!wheels.length && (
          <p className="muted">建立第一個轉盤，放進你的選項。</p>
        )}

        {!!filter && !visibleWheels.length && (
          <p className="muted">
            此標籤沒有轉盤。{" "}
            <button type="button" onClick={() => onFilterChange("")}>
              顯示全部
            </button>
          </p>
        )}
      </div>
    </section>
  );
}
