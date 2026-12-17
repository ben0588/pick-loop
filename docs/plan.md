# 專案計畫清單（Plan & Roadmap）

本文件追蹤 **PickLoop 轉轉樂** 的已完成里程碑與後續優化規劃。每次完成重要任務後，請同步更新勾選狀態與 [change-log.md](./change-log.md)。

---

## 已完成里程碑

### Phase 0 — 核心 MVP（v0.1.0）
- [x] 多轉盤與多標籤建立、篩選、編輯、複製、刪除
- [x] 逐項新增、批次貼上、TXT/JSON 匯入與備份匯出
- [x] `crypto.getRandomValues` 無偏差等機率抽選與 Web Animations API 轉盤動畫
- [x] `localStorage` 600ms 防抖自動保存與讀取損毀保護
- [x] `lib/data.ts` 資料驗證與基礎單元測試（5 項）

### Phase 1 — 視覺體驗與動態導覽（v0.2.0）
- [x] 精密轉盤舞台（刻度環、寶石軸心指針、等寬數值、結果票根與單輪停用）
- [x] 整合 Stageshow 動態產品導覽舞台（`PickLoopDemo.tsx` 與 `kit/`）
- [x] 選項清單批次啟停、即時搜尋列（>8 項自動顯示）與基本 WCAG 2.2 AA 基礎

### Phase 2 — 架構深化、現代 Web 標準與文件治理（v0.3.0）
- [x] 抽離純領域深模組 `lib/wheel-domain.ts` 與常數定義 `lib/data.ts`
- [x] 抽離可注入儲存介面 `lib/storage.ts` 與 `lib/use-pickloop-store.ts`
- [x] 拆分 `app/page.tsx` 為高內聚 UI 模組（`ConfirmDialog`、`TurntableStage`、`WheelSidebar`、`WheelEditor`、`ShowcaseDrawer`）
- [x] 以 `next/dynamic` 延遲載入 Stageshow 示範舞台，降低首屏載入成本
- [x] 以原生 `<dialog>` + `closedby="any"` + `@starting-style` 取代 `window.confirm()`
- [x] 補齊 `<meta name="color-scheme">`、自適應捲軸與深色對比度修正
- [x] 補齊並列地標結構、Skip Link、`Ctrl / ⌘ + Enter` 轉盤快捷鍵（IME 安全）與行動端 16px 防縮放輸入框
- [x] 擴充領域與儲存測試至 14 項（`tests/wheel-domain.test.ts`、`tests/storage.test.ts`）
- [x] 建立 `docs/change-log.md`、`docs/plan.md`、`GLOSSARY.md`、`AGENTS.md` 並更新 `README.md`

### Phase 3 — 轉盤特效、專注模式、音效與復原體驗（v0.4.0）
- [x] **全站 UI/UX 色彩與 WCAG 2.2 AA 對比度系統**
  - 說明：導入 CSS `light-dark()`、非文字邊框對比（`--control-border` ≥ 3:1）與 Windows 高對比（`forced-colors`）支援，並透過 `tests/palette-contrast.test.ts` 自動化檢核。
- [x] **Canvas 2D 慶祝特效與 Web Audio 輕量撥針音效**
  - 說明：實作 `TurntableCanvasFx.tsx`（星火盛典、煙火狂想、極光星瀑、優雅克制）與 `lib/turntable-audio.ts` 純瀏覽器即時合成棘輪撥針與揭曉和弦音效（預設靜音、無外部音檔）。
- [x] **側邊欄位收合互動（專注模式）與滑出設定抽屜**
  - 說明：桌面寬度（`>= 1024px`）可一鍵收合左側編輯欄並設為 `inert`；設定抽屜改採原生 `<dialog>` Top Layer 與 `overscroll-behavior: contain`。
- [x] **刪除選項／轉盤與批次停用復原機制（Undo Toast）**
  - 說明：於 `components/UndoToast.tsx` 提供 6 秒可點擊「復原」提示列，支援懸停／聚焦暫停、`ariaNotify()` + Live Region 雙軌播報。

### Phase 4 — 品牌 SEO 升級、派對遊樂正式版視覺系統與行動 RWD 精修（v0.5.0）
- [x] **正式品牌更名與 SEO 結構強化**
  - 說明：品牌定案為 **PickLoop 轉轉樂**，`<title>` 前置高搜尋量詞「`線上轉盤・轉轉樂免費隨機抽籤工具 | PickLoop`」，補齊 `WebApplication` / `FAQPage` JSON-LD、`manifest.ts`、作者 GitHub 個人連結（`https://github.com/ben0588`）與 `tests/seo.test.ts`。
- [x] **四套完整設計版本與正式版定案「派對遊樂（Carnival Pop）」**
  - 說明：依 UI/UX、色彩與動效規範打造 V1 精工和紙、V2 派對遊樂、V3 劇院聚光、V4 瑞士機能四套完整設計版本（涵蓋介面結構、字體、色階與轉盤旋轉物理曲線），開發模式自動提供 Tab 即時切換與設計理據面板；正式版鎖定 **V2 派對遊樂＋星火盛典（5s）** 並自動 tree-shake 移除開發工具。
- [x] **行動端 RWD 全面檢核與微調（320px–1023px）**
  - 說明：修正窄螢幕（320px–360px）轉盤寬度計算避免卡片溢位、收斂結果卡上方留白使首屏容納完整轉盤與主鈕、全面對齊 44×44px 觸控目標、補齊 `100dvh` 與 `env(safe-area-inset-bottom)` 安全區，並將 `:hover` 動效限定於 `@media (hover: hover) and (pointer: fine)`。

---

## 後續計畫清單（Backlog）

### P1 — 近期優先（品質與資產同步）
- [ ] **重新產製新版派對遊樂 OG 分享圖（`public/og-image.png`）**
  - 說明：更新 Open Graph 分享圖視覺為「PickLoop 轉轉樂」與派對遊樂主題色，確保社群轉貼預覽與網站一致。
- [ ] **端對端瀏覽器測試（Playwright / Lighthouse Accessibility）**
  - 說明：針對核心流程（新增選項 → 轉動 → 停用結果 → 刪除轉盤 `<dialog>` 確認 → 復原 → 外觀切換與匯入匯出）與行動端 320px/390px 斷點建立自動化 E2E 與 axe-core 無障礙檢查。

### P2 — 中期增強（功能延伸）
- [ ] **權重抽選模式（選配）**
  - 說明：保留預設等機率模式，允許進階轉盤為個別選項設定正整數權重，需擴充 `Data` Schema 至 `version: 2` 並在 `lib/storage.ts` 加入 v1 → v2 自動遷移。
- [ ] **轉盤快速洗牌與依名稱排序**
  - 說明：於選項清單工具列提供「隨機打散順序」與「清除已停用選項」，方便多輪淘汰抽獎。

### P3 — 長期演進（資料與跨裝置）
- [ ] **IndexedDB 儲存後端切換**
  - 說明：透過 `lib/storage.ts` 現有介面擴充非同步儲存適配器，突破 `localStorage` ~5MB 容量上限，支援更大型 5,000 項轉盤集合。
- [ ] **URL 分享單一轉盤（壓縮編碼）**
  - 說明：免後端將小型轉盤編碼進 URL Hash，讓朋友點擊即可匯入同一個轉盤一起決定。
