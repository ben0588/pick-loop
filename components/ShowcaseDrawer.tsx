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
  open: boolean;
  mounted: boolean;
  theme: "light" | "dark";
  runKey: number;
  onToggleTheme: () => void;
  onReplay: () => void;
};

export function ShowcaseDrawer({
  open,
  mounted,
  theme,
  runKey,
  onToggleTheme,
  onReplay,
}: ShowcaseDrawerProps) {
  if (!mounted) return null;

  return (
    <div
      className="collapsible-curtain showcase-curtain"
      data-open={open ? "true" : "false"}
      inert={!open || undefined}
      aria-hidden={!open || undefined}
    >
      <div className="collapsible-curtain-inner">
        <section
          className="showcase-section p-4 sm:p-6 mb-5 sm:mb-6"
          aria-label="互動操作示範"
        >
          <div className="showcase-header flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-5">
            <div className="showcase-title-group">
              <span className="showcase-badge">動態導覽示範</span>
              <h2>三秒看懂「轉個念」：新增想法、點中間「念」開轉、收下決定</h2>
              <p>
                同步最新和紙素白介面與軸心「念」直覺點擊互動，並支援深淺舞台檢視與煙火狂想 6 秒特效。
              </p>
            </div>
            <div className="showcase-actions flex items-center gap-2 flex-wrap">
              <button type="button" onClick={onToggleTheme}>
                {theme === "light" ? "深色舞台" : "淺色舞台"}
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
      </div>
    </div>
  );
}
