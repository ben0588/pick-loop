# 更新紀錄（Change Log）

本文件記錄 **PickLoop 轉轉樂** 各版本的功能演進、架構調整、無障礙與現代化 Web 標準優化。版本號採用語意化版本（Semantic Versioning）。

---

## [Unreleased]
### 介面精簡、深色模式調和與匯入分析流程（UI/UX & Backup）
- **純圖示頁首與輪盤左側專注模式切換（`app/page.tsx`、`components/TurntableStage.tsx`、`app/globals.css`）**：將頁首右上角控制項統一為純圖示按鈕（齒輪「設定」與太陽／月亮「深淺切換」），並將「專注模式」切換鈕移至轉盤卡片左上側，操作更貼近側欄收合方向。
- **深色模式主按鈕色階調和（`app/globals.css`、`tests/palette-contrast.test.ts`）**：新增 `--accent-solid-ink` 語意 Token，將深色版「劇院聚光」的「開始轉盤」按鈕、旋轉中軸心與主要按鈕由藍紫改為與指針一致的香檳金漸層（`#e8bc66` → `#d4a243`）搭深曜石字（`#19161f`），全數維持 WCAG 2.2 AA 對比度檢核通過。
- **編輯面板精簡與視覺統一（`components/WheelEditor.tsx`、`app/page.tsx`、`components/dev/DevWorkbench.tsx`、`app/globals.css`）**：移除「編輯轉盤」右上角「管理」下拉選單，改為單一刪除圖示按鈕並保留原生 `<dialog>` 二次確認；全站所有展開／收合圖示統一改為寬版上下箭頭（Chevron）；精簡「一次貼上多個選項」兩個核取方塊文案並改為單行不換行顯示。
- **上傳分析匯入彈窗與單一 JSON 備份匯出（`lib/wheel-domain.ts`、`components/ImportAnalysisDialog.tsx`、`components/SettingsExperience.tsx`、`lib/seo.ts`、`tests/wheel-domain.test.ts`）**：設定抽屜改為單一 JSON／TXT 檔案上傳區（支援拖曳），上傳後以 `analyzeImportAgainstData()` 與現有轉盤比對數量、同名轉盤與上限，並透過原生 `<dialog>` 彈窗讓使用者選擇「單純加入」或「覆蓋全部轉盤」（皆支援 Undo Toast 復原）；匯出備份精簡為單一「匯出全部轉盤（JSON）」按鈕。

### 資料保護（Storage）
- **持久化儲存請求（`lib/storage.ts`、`lib/use-pickloop-store.ts`）**：使用者首次編輯並成功儲存後呼叫 `navigator.storage.persist()`，請瀏覽器避免因空間壓力自動清除 `pickloop:data`；已持久化時不重複請求，不支援或被拒時靜默略過。此機制不影響使用者手動清除或「關閉時清除網站資料」設定。
---
## [0.5.0] - 2026-12-16

完成 **Phase 4 品牌 SEO 升級、四版本設計系統（正式版預設淺色「派對遊樂」＋深色「劇院聚光」與星火盛典特效）、介面文案與互動細節精修及行動 RWD 優化**，維持 `version: 1` 本機資料格式 100% 相容。

### 品牌定位、SEO 與作者資訊（Branding & SEO）
- **正式更名為「PickLoop 轉轉樂」（`lib/seo.ts`、`app/layout.tsx`、`app/manifest.ts`）**：將 `<title>` 調整為搜尋高權重前置結構「`線上轉盤・轉轉樂免費隨機抽籤工具 | PickLoop`」，同步更新 OG / Twitter Metadata、JSON-LD（`WebApplication` 與 `FAQPage`）、PWA Manifest、頁首標題、轉盤中央「轉」軸心與互動示範文案。
- **Footer 作者 GitHub 連結（`app/page.tsx`、`lib/seo.ts`）**：於頁尾新增作者 GitHub 個人主頁連結（`https://github.com/ben0588`）並同步寫入 `metadata.authors` 與 JSON-LD `author` 結構化資料。

### 四套設計版本與正式版雙主題（Design Editions & Motion）
- **四套完整 UI/UX + 配色 + 旋轉物理版本（`lib/preferences.ts`、`app/globals.css`、`components/TurntableStage.tsx`）**：規劃 **V1 精工和紙（Craft Studio）**、**V2 派對遊樂（Carnival Pop）**、**V3 劇院聚光（Stage Noir）**、**V4 瑞士機能（Swiss Kinetic）**，每套皆獨立定義色彩對比、圓角／陰影層級、字體、蓄力與減速物理曲線及指針撥動節奏。
- **正式版雙主題連動＋開發模式自由切換**：正式環境預設淺色套用 **V2 派對遊樂（`carnival-pop`）**、深色套用 **V3 劇院聚光（`stage-noir`）**，並統一搭配 **星火盛典（5s）** 特效與零 FOUC 首屏初始化腳本；開發模式（`npm run dev`）維持頂部四版本與特效獨立手動切換列及可展開「設計理據」卡片，正式建置會完整 tree-shake 移除。
- **介面精簡與互動細節升級（`components/TurntableStage.tsx`、`components/UndoToast.tsx`、`components/WheelSidebar.tsx`、`components/WheelEditor.tsx`、`app/globals.css`、`lib/data.ts`）**：
  - 全面移除標籤介面改以獨立轉盤命名與清單切換（維持 v1 JSON 備份欄位相容），並取消新增選項時的上方通知區塊。
  - 精簡轉盤右側說明文案與快捷鍵提示、放大主按鈕下方與區塊間距，並重新對齊左側欄標題、輸入框、批次貼上區與選項列高度與間距。
  - 將復原 Toast 縮短為 `3.2s`、移除 hover 暫停並精簡外觀高度；改以 `appearance: none` 與 CSS Mask 實作跟隨各主題配色的自訂 Checkbox（含 WCAG 對比與 `forced-colors` 支援）；為 `uid()` 補上非 HTTPS 區網環境的 `crypto.getRandomValues` UUID v4 回退與 `next.config.ts` `allowedDevOrigins` 設定。
  - 將 `:hover` 動效限定於 `@media (hover: hover) and (pointer: fine)`、採用 `color-mix(in oklab, ...)`、主題化 `::selection` 與 `caret-color`，並將 `linear()` 彈簧曲線改為內聯宣告加 `cubic-bezier` 回退。

### 行動裝置 RWD 檢核與優化（Mobile RWD）
- **320px–1023px 版面與觸控精修（`app/globals.css`）**：將 `.wheel-wrap` 改為 `min(100%, 420px, max(232px, calc(100dvh - 280px)))` 消除 320px–360px 溢位風險、壓縮行動端結果卡冗餘留白讓轉盤與主鈕同屏呈現、確保觸控目標達 44×44px、於小螢幕微調派對遊樂圓角比例（`18px / 24px`），並補齊設定抽屜 `100dvh` 與 `env(safe-area-inset-bottom)` 安全區間距。

### 測試覆蓋（Testing）
- 更新 `tests/palette-contrast.test.ts`（自動驗證 4 套設計版本 × 淺／深模式 WCAG 2.2 AA 對比度含自訂 Checkbox 與 pointer hover 保護）、`tests/preferences.test.ts`、`tests/data.test.ts`、`tests/wheel-domain.test.ts` 與 `tests/seo.test.ts`，總測試數達 22 項全數通過。

---

## [0.4.0] - 2026-12-10

完成 **Phase 3 視覺與互動大更新**，並同步整合手動深淺外觀切換與誤操作復原機制（Undo Toast），維持 `version: 1` 資料格式 100% 相容。

### 視覺與色彩系統（Visual System & Palette Presets）
- **4 套精選配色方案（`app/globals.css`、`lib/preferences.ts`）**：新增 **紫晶（Amethyst，預設）**、**青瓷（Celadon）**、**靛藍（Cobalt）**、**柿紅（Persimmon）** 四套完整深淺色設計 Token 與 6 色釉面盤面扇區，全面以 CSS `light-dark()` 統一管理並於互動控制項導入 `--control-border`（滿足 WCAG 1.4.11 ≥ 3:1 非文字對比度）。
- **手動深淺外觀切換與零 FOUC 首屏同步（`app/layout.tsx`、`components/ImportExportPanel.tsx`）**：於「外觀、匯入與設定」提供三態外觀模式（跟隨系統並顯示目前 OS 外觀／淺色／深色），於 `<head>` 的 `<meta name="color-scheme">` 後緊接極簡同步腳本載入已存外觀與配色，並以 `:root:has(> head > meta[name="color-scheme"][content="..."])` 映射回 CSS `color-scheme`、監聽跨分頁 `storage` 事件即時同步，且同步套用至 Stageshow 示範舞台。
- **Windows 高對比支援（`forced-colors: active`）**：為面板、按鈕、盤面邊界、指針與落定扇區補齊系統色回退，並僅於配色預覽色點使用 `forced-color-adjust: none`。

### 轉盤旋轉與落定特效（Turntable Motion & Feedback）
- **指針機械撥動與啟動手感（`components/TurntableStage.tsx`）**：啟動轉盤時加入輕微 6° 回拉蓄力曲線；旋轉過程中以 `requestAnimationFrame` 讀取合成層 `DOMMatrix` 角度，於每跨越扇區邊界時觸發輕量指針撥動微動效（含 55ms 節流防止高扇區數抖動）。
- **無毛邊精工圓盤結構（`components/TurntableStage.tsx`、`app/globals.css`）**：將靜態外框底盤陰影（`.wheel-chassis`）與高解析度靜態外圈金屬感邊框（`.wheel-rim-overlay`，`shape-rendering="geometricPrecision"`）自旋轉圖層分離並覆蓋旋轉盤面外緣 3px 接縫；盤面改以 `560×560` 座標系搭配無外弧描邊的扇區填色與獨立放射狀分隔線，且僅於旋轉期間啟用 `will-change: transform`，徹底消除旋轉與靜止時的圓周鋸齒毛邊與色彩滲邊。
- **全舞台落定慶祝特效**：結果落定時觸發雙層全圓盤擴散光波環、指針頂端 7 道星芒射線、橫跨整個轉盤半徑的 28 枚彩帶／菱形／釉點拋物線灑落粒子、軸心雙漣漪彈跳、顯著中獎扇區高亮（非中獎區淡化對比）與結果票根掃光進場動效；全數動效皆僅動畫 `transform` / `opacity`，並以 `@media (prefers-reduced-motion: no-preference)` 採選用式啟用，減少動態模式下仍完整保留靜態中獎扇區高亮。

### 專注模式與誤操作復原（Focus Mode & Undo Toast）
- **可收合側邊欄「專注模式」（`app/page.tsx`、`app/globals.css`）**：桌面與平板寬度（`> 860px`）可於頁首一鍵收合左側編輯欄，將轉盤放大置中並記住狀態；收合時於編輯區套用原生 `inert` 與 `aria-hidden` 維持乾淨鍵盤 Tab 順序，並於舞台上方提供快捷返回鈕；行動裝置（`<= 860px`）保持原本上下排版不受影響。
- **無障礙復原提示列（`components/UndoToast.tsx`）**：刪除選項、刪除轉盤、全部停用或本輪暫時停用結果後，於底部通知區顯示 6 秒可點擊「復原」提示列，完整還原順序與啟用狀態；懸停或鍵盤聚焦自動暫停倒數、對話框開啟時自動抑制、以 `ariaNotify()` 搭配預掛載 `aria-live="polite"` 雙軌播報。

### 測試覆蓋（Testing）
- 新增 `tests/preferences.test.ts`（深淺模式、配色方案與專注模式偏好讀寫及異常保護）與 `tests/palette-contrast.test.ts`（直接解析 `app/globals.css` 自動驗證 4 套配色 × 深淺色共 200 組 WCAG 2.2 AA 對比度規則與 Stageshow 隔離），總測試數由 14 項提升至 19 項。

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
