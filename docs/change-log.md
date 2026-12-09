# 更新紀錄（Change Log）

本文件記錄 **轉個念 · PickLoop** 各版本的功能演進、架構調整、無障礙與現代化 Web 標準優化。版本號採用語意化版本（Semantic Versioning）。

---

## [0.3.0] - 2026-12-09

結合專案現況與 `.agents` 技能標準（`codebase-design`、`modern-web-guidance`、`ui-ux-pro-max`、`tdd`、`domain-modeling`、`writing-for-agents`），進行全面架構深化、現代 Web 平台升級、無障礙強化與文件治理。

### 架構與測試（Architecture & Testing）
- **深化純領域模組（`lib/wheel-domain.ts`）**：將原本集中於 `app/page.tsx`（1,193 行）的所有轉盤生命週期、標籤管理、選項去重／批次啟停、TXT/JSON 匯入匯出解析與轉盤扇區旋轉幾何演算法抽離為純函式深模組，統一維護所有業務不變量（200 轉盤上限、5,000 選項上限、空白名稱回復、時間設定驗證）。
- **常數集中化（`lib/data.ts`）**：匯出 `MAX_WHEELS`、`MAX_OPTIONS`、`MAX_IMPORT_BYTES`、`VALID_DURATIONS`、`DEFAULT_WHEEL_NAME`、`DEFAULT_OPTION_NAME`，消除分散魔術數字。
- **可注入儲存適配層（`lib/storage.ts`、`lib/use-pickloop-store.ts`）**：為 `readData` / `writeData` / `readRawData` 支援可注入 `StorageLike` 介面，並抽離 `usePickLoopStorage` Hook 管理 600ms 防抖保存、`pagehide`/`visibilitychange` 補存與資料損毀保護模式。
- **UI 模組化與按需載入（`components/`）**：拆分 `ConfirmDialog`、`TurntableStage`、`WheelSidebar`、`WheelEditor`、`ImportExportPanel`、`ShowcaseDrawer`；其中 `ShowcaseDrawer` 改以 `next/dynamic` 動態載入 `PickLoopDemo`，減少初次進頁的 JS Bundle 體積。
- **擴充單元測試（`tests/`）**：新增 `tests/wheel-domain.test.ts` 與 `tests/storage.test.ts`，總測試案例由 5 項擴增至 14 項，涵蓋轉盤操作、選項上限、匯入合併、匯出格式、旋轉幾何與儲存損毀恢復。

### 現代 Web 平台與無障礙（Modern Web & Accessibility）
- **原生 `<dialog>` 取代阻塞式 `window.confirm()`（`components/ConfirmDialog.tsx`）**：
  - 使用 `showModal()` 取得原生 Top Layer、背景 `inert`、焦點限制、`Esc` 與行動裝置返回手勢關閉，預設聚焦於安全操作（「取消」）。
  - 支援 `closedby="any"` 點擊背景關閉，並附帶 `pointerdown`/`pointerup` 邊界座標偵測 Fallback（避免文字反白拖曳誤關）。
  - 套用 `dialog:modal` 與 `dialog::backdrop` 的 `overscroll-behavior: contain` 防止背景滾動穿透，搭配 `@starting-style`、`transition-behavior: allow-discrete` 與 `overlay` 轉場（附 Firefox/Safari `data-closing` 離場 Fallback）。
- **深淺色主題同步與防閃爍（`app/layout.tsx`、`app/globals.css`、`app/page.tsx`）**：
  - 於 `app/layout.tsx` 宣告 `viewport.colorScheme = "light dark"`（輸出 `<meta name="color-scheme">`），減少首次載入白屏閃爍。
  - 監聽 `matchMedia("(prefers-color-scheme: dark)")` 的 `change` 事件，使系統外觀切換時能即時同步示範舞台主題。
  - 新增深淺色自適應 `scrollbar-color: light-dark(...)` 與 WebKit Fallback，並修正深色模式下主 CTA、危險確認按鈕與跳過連結的文字對比度（`--accent-solid`、`--danger-solid`）。
- **語意地標與鍵盤體驗**：
  - 調整頂層語意地標為並列 `<header>` / `<main>` / `<footer>`，並新增鍵盤「跳至主要轉盤」Skip Link（`.visually-hidden`）。
  - 新增 `Ctrl / ⌘ + Enter` 轉盤快捷鍵（內建中文輸入法 `isComposing` 防護與對話框開啟鎖定），補齊桌面快捷鍵提示。
  - 行動裝置（`<= 860px`）表單輸入框字級提升至 `16px` 避免 iOS Safari 自動放大，並為按鈕加上 `touch-action: manipulation`。
  - 「管理」選單支援點擊外部自動關閉，修正刪除轉盤或標籤時篩選狀態與盤面角度殘留的問題。

### 文件與 Agent 協作（Docs & Agent Readiness）
- 新增 `docs/change-log.md` 與 `docs/plan.md` 作為專案變更與路線圖單一來源。
- 新增 `GLOSSARY.md` 定義 PickLoop 領域術語表，以及 `AGENTS.md` 提供 AI Agent 專案導引與瀏覽器支援策略。
- 修正 `README.md` 開發伺服器埠號說明（`http://localhost:3001`）並全面更新專案架構與文件索引。

---

## [0.2.0] - 2026-12-08

### UI/UX 與產品導覽升級
- **精密轉盤舞台與讀數設計**：新增外圈刻度環（Calibration Bezel）、寶石軸心指針、等寬數值（Tabular Numerals）與結果票根區，抽中後可一鍵「本輪暫時停用此項」。
- **Stageshow 動態產品導覽舞台**：整合 `components/stageshow/PickLoopDemo.tsx` 與 `components/stageshow/kit/`，提供頂部一鍵展開自動腳本演示、深淺色舞台切換、重播與 `prefers-reduced-motion` 靜態海報幀。
- **操作台與無障礙強化（WCAG 2.2 AA）**：定義 6 種互動狀態、44×44px 觸控目標、非單靠色彩的儲存狀態圖示（`✓` / `⟳` / `⚠`）；選項清單支援「全部啟用／全部停用」、超過 8 項自動顯示搜尋列，並支援 `Escape` 關閉選單與提示。

---

## [0.1.0] - 初版發布

### 核心功能（MVP）
- 多轉盤建立、改名、複製、刪除，以及多標籤分類與篩選。
- 逐項新增（Enter）、多行批次貼上（可選逗號／頓號／Tab 分隔與去重）、即時預覽。
- `.txt` / `.json` 檔案匯入預覽與確認（支援新建轉盤或合併至目前轉盤），以及全部轉盤 JSON、單一轉盤 JSON、選項 TXT 匯出。
- 瀏覽器 `localStorage` 自動儲存（600ms 合併寫入、離頁補存與讀取異常保護）。
- 使用 `crypto.getRandomValues` 實作無偏差等機率抽選，搭配 Web Animations API 旋轉與 `prefers-reduced-motion` 支援。
- 超過 16 項改用序號、超過 60 項改用 60 扇區分組色塊；選項清單每頁 50 項分頁。
- 建立 `lib/data.ts` 核心驗證與 `tests/data.test.ts` 初始單元測試。
