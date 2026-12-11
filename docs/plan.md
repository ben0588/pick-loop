# 專案計畫清單（Plan & Roadmap）

本文件追蹤 **轉個念 · PickLoop** 的已完成里程碑與後續優化規劃。每次完成重要任務後，請同步更新勾選狀態與 [change-log.md](./change-log.md)。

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
- [x] 拆分 `app/page.tsx` 為高內聚 UI 模組（`ConfirmDialog`、`TurntableStage`、`WheelSidebar`、`WheelEditor`、`ImportExportPanel`、`ShowcaseDrawer`）
- [x] 以 `next/dynamic` 延遲載入 Stageshow 示範舞台，降低首屏載入成本
- [x] 以原生 `<dialog>` + `closedby="any"` + `@starting-style` 取代 `window.confirm()`
- [x] 補齊 `<meta name="color-scheme">`、系統深淺色即時同步、自適應捲軸與深色對比度修正
- [x] 補齊並列地標結構、Skip Link、`Ctrl / ⌘ + Enter` 轉盤快捷鍵（IME 安全）與行動端 16px 防縮放輸入框
- [x] 擴充領域與儲存測試至 14 項（`tests/wheel-domain.test.ts`、`tests/storage.test.ts`）
- [x] 建立 `docs/change-log.md`、`docs/plan.md`、`GLOSSARY.md`、`AGENTS.md` 並更新 `README.md`

### Phase 3 — UI/UX 視覺、配色方案、轉盤特效、專注模式與復原體驗（v0.4.0）
- [x] **全站 UI/UX 顏色與視覺系統分析與調整**
  - 說明：全面重構設計系統色階與元件邊框對比度（WCAG 1.4.11 ≥ 3:1），以 CSS `light-dark()` 與 4 套精選配色方案（紫晶、青瓷、靛藍、柿紅）搭配深淺色與 Windows 高對比（`forced-colors`）支援。
  - 驗收：透過 `tests/palette-contrast.test.ts` 直接解析 `app/globals.css` 驗證 4 套配色 × 深淺色全部通過 WCAG 2.2 AA 對比度檢核，並完整維持 Stageshow 隔離樣式。
- [x] **轉盤旋轉與落定特效強化**
  - 說明：新增啟動微蓄力回拉、與盤面即時角度同步的指針機械撥動節奏、軸心共鳴光暈與漣漪、落定目標扇區發光高亮與輕量釉色粒子慶祝動效。
  - 驗收：全數僅使用 `transform` / `opacity` 保持 60fps，且以 `@media (prefers-reduced-motion: no-preference)` 精準控制動效並保留減少動態下的靜態落定高亮。
- [x] **側邊欄位收合互動（專注轉盤模式）**
  - 說明：於桌面與平板寬度（`> 860px`）提供頂部一鍵「專注模式／展開編輯欄」切換與轉盤區快捷返回鈕，將轉盤放大置中並持久化偏好至本機。
  - 驗收：收合時於桌面套用原生 `inert` 與 `aria-hidden` 避免鍵盤焦點誤入隱藏表單，並於行動端（`<= 860px`）完整保留既有上下排版。
- [x] **手動主題切換（跟隨系統 / 淺色 / 深色）**
  - 說明：於「外觀、匯入與設定」提供三態深淺外觀控制（顯示目前系統狀態），搭配首屏同步 inline script 覆寫 `<meta name="color-scheme">` 與 `data-palette` 防止 FOUC，並監聽跨分頁 `storage` 同步。
- [x] **刪除選項／轉盤與批次停用復原機制（Undo Toast）**
  - 說明：新增 `components/UndoToast.tsx` 於刪除選項、刪除轉盤、全部停用或本輪暫時停用後提供 6 秒可點擊「復原」提示列，支援滑鼠懸停與鍵盤聚焦自動暫停倒數、`ariaNotify()` + ARIA Live Region 雙軌播報與對話框開啟時暫停顯示。

---

## 後續計畫清單（Backlog）

### P1 — 近期優先（品質與自動化驗證）
- [ ] **端對端瀏覽器測試（Playwright / Lighthouse Accessibility）**
  - 說明：針對核心流程（新增選項 → 轉動 → 停用結果 → 刪除轉盤 `<dialog>` 確認 → 復原 → 外觀切換與匯入匯出）建立自動化 E2E 與 axe-core 無障礙檢查。
  - 驗收：CI 或本機一鍵通過鍵盤導覽、對比度與無 Console 錯誤驗證。

### P2 — 中期增強（功能延伸）
- [ ] **權重抽選模式（選配）**
  - 說明：保留預設等機率模式，允許進階轉盤為個別選項設定正整數權重，需擴充 `Data` Schema 至 `version: 2` 並在 `lib/storage.ts` 加入 v1 → v2 自動遷移。
  - 驗收：v1 備份可無痛升版，未啟用權重時完全維持 v1 簡潔介面。
- [ ] **轉盤快速洗牌與依名稱排序**
  - 說明：於選項清單工具列提供「隨機打散順序」與「清除已停用選項」，方便多輪淘汰抽獎。
  - 驗收：純函式寫入 `lib/wheel-domain.ts` 並附單元測試。
- [ ] **Web Audio 輕量撥針音效（預設關閉或可靜音）**
  - 說明：轉盤通過扇區邊界時可選配極輕微的機械棘輪撥片聲，尊重靜音開關與 `prefers-reduced-motion`。
  - 驗收：不引入外部音檔資產，純 Web Audio API 合成且不阻塞主執行緒。

### P3 — 長期演進（資料與跨裝置）
- [ ] **IndexedDB 儲存後端切換**
  - 說明：透過 `lib/storage.ts` 現有介面擴充非同步儲存適配器，突破 `localStorage` ~5MB 容量上限，支援更大型 5,000 項轉盤集合。
  - 驗收：保留 `localStorage` 自動遷移與失敗回退能力。
- [ ] **URL 分享單一轉盤（壓縮編碼）**
  - 說明：免後端將小型轉盤編碼進 URL Hash，讓朋友點擊即可匯入同一個轉盤一起決定。
  - 驗收：支援長度檢查、格式驗證與匯入前預覽，不自動覆蓋使用者現有資料。
