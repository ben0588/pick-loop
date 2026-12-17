"use client";

import { type Wheel } from "../lib/data";

export type WheelSidebarProps = {
  wheels: Wheel[];
  activeId: string;
  onSelectWheel: (id: string) => void;
  onAddWheel: () => void;
};

export function WheelSidebar({
  wheels,
  activeId,
  onSelectWheel,
  onAddWheel,
}: WheelSidebarProps) {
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

      <div className="wheel-list">
        {wheels.map((w) => (
          <button
            type="button"
            className={`wheel-item ${w.id === activeId ? "selected" : ""}`}
            key={w.id}
            onClick={() => onSelectWheel(w.id)}
            aria-pressed={w.id === activeId}
          >
            <span className="wheel-item-info">
              <span className="wheel-item-name">{w.name}</span>
            </span>
            <small>{w.options.filter((o) => o.enabled).length} 個選項</small>
          </button>
        ))}

        {!wheels.length && (
          <p className="muted">建立第一個轉盤，放進你的選項。</p>
        )}
      </div>
    </section>
  );
}
