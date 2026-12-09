"use client";

import dynamic from "next/dynamic";

const PickLoopDemo = dynamic(
  () => import("./stageshow/PickLoopDemo").then((mod) => mod.PickLoopDemo),
  {
    ssr: false,
    loading: () => (
      <div className="showcase-loading" role="status">
        正在載入互動操作示範…
      </div>
    ),
  }
);

export type ShowcaseDrawerProps = {
  theme: "light" | "dark";
  runKey: number;
  onToggleTheme: () => void;
  onReplay: () => void;
};

export function ShowcaseDrawer({
  theme,
  runKey,
  onToggleTheme,
  onReplay,
}: ShowcaseDrawerProps) {
  return (
    <section className="showcase-section" aria-label="互動操作示範">
      <div className="showcase-header">
        <div className="showcase-title-group">
          <span className="showcase-badge">動態導覽示範</span>
          <h2>三秒看懂「轉個念」：新增想法、轉動盤面、收下決定</h2>
          <p>
            以真實產品比例呈現：在左側輸入選項、右側啟動轉盤，結果立即落定。支援自動循環與無障礙靜態海報幀。
          </p>
        </div>
        <div className="showcase-actions">
          <button type="button" onClick={onToggleTheme}>
            {theme === "light" ? "切換深色舞台" : "切換淺色舞台"}
          </button>
          <button type="button" onClick={onReplay}>
            ↻ 重播示範
          </button>
        </div>
      </div>
      <div className="showcase-stage-wrap">
        <PickLoopDemo key={`${runKey}-${theme}`} theme={theme} />
      </div>
    </section>
  );
}
