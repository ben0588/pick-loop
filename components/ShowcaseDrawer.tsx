"use client";

import dynamic from "next/dynamic";

function ShowcaseSkeleton() {
  return (
    <div
      className="showcase-skeleton skeleton"
      aria-busy="true"
      aria-hidden="true"
      inert
    >
      <div className="showcase-skeleton-window">
        <div className="showcase-skeleton-bar" />
        <div className="showcase-skeleton-body">
          <div className="showcase-skeleton-side hidden sm:flex">
            <span className="sk-block sk-h-sm sk-w-60" />
            <span className="sk-block sk-h-md sk-w-full" />
            <span className="sk-block sk-h-md sk-w-80" />
            <span className="sk-block sk-h-md sk-w-70" />
          </div>
          <div className="showcase-skeleton-list">
            <span className="sk-block sk-h-lg sk-w-full" />
            <span className="sk-block sk-h-md sk-w-90" />
            <span className="sk-block sk-h-md sk-w-80" />
            <span className="sk-block sk-h-md sk-w-70" />
          </div>
          <div className="showcase-skeleton-wheel-col">
            <span className="sk-block showcase-skeleton-circle" />
            <span className="sk-block sk-h-lg sk-w-80 sk-pill" />
          </div>
        </div>
      </div>
    </div>
  );
}

const PickLoopDemo = dynamic(
  () => import("./stageshow/PickLoopDemo").then((mod) => mod.PickLoopDemo),
  {
    ssr: false,
    loading: () => <ShowcaseSkeleton />,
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
              <h2>三秒看懂「PickLoop 轉轉樂」：新增選項、點中間「轉」開轉、揭曉結果</h2>
              <p>
                同步正式版「派對遊樂」視覺與軸心「轉」直覺點擊互動，並支援深淺舞台檢視與星火盛典 5 秒慶祝特效。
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
            {mounted ? <PickLoopDemo key={`${runKey}-${theme}`} theme={theme} /> : <ShowcaseSkeleton />}
          </div>
        </section>
      </div>
    </div>
  );
}
