# 轉個念 · PickLoop

選不出來，就轉個念。

以 Next.js 16 + React 19 + TypeScript 打造的單頁選擇轉盤，所有資料保存於本機瀏覽器，無需帳號或後端伺服器。

---

## 本機執行

需要 **Node.js 20.9** 以上版本。

```sh
npm install
npm run dev
```

啟動後開啟 `http://localhost:3001`（開發腳本預設使用 3001 埠）。Windows PowerShell 若限制執行 `npm.ps1`，請改用 `npm.cmd`。

### 常用指令

```sh
npm test           # 執行 Node 原生單元測試（tests/*.test.ts）
npm run typecheck  # TypeScript 嚴格型別檢查（tsc --noEmit）
npm run build      # 建立正式環境建置（next build）
npm start          # 啟動正式環境伺服器
```

---

## 核心功能與版本特色

### 轉盤與選項管理
- **多轉盤與標籤分類**：支援建立、改名、複製、刪除轉盤，以及多標籤分類與篩選。
- **彈性新增選項**：支援 Enter 逐項新增、多行批次貼上（可選逗號／頓號／Tab 分隔）、即時預覽、略過空白與可選移除重複。
- **高效清單操作**：支援單筆編輯／刪除／暫時停用、一鍵「全部啟用／全部停用」、超過 8 項自動顯示即時搜尋列，以及每頁 50 項分頁。
- **匯入與備份**：支援 `.txt` / `.json` 檔案匯入前預覽確認（新建轉盤或合併至目前轉盤）；支援全部轉盤 JSON、目前轉盤 JSON、目前選項 TXT 匯出。

### 精密轉盤舞台與抽選機制
- **公平隨機演算法**：使用 `crypto.getRandomValues` 拒絕採樣（Rejection Sampling）確保無偏差等機率抽選。
- **視覺與動效**：外圈刻度環（Calibration Bezel）、寶石軸心指針、Web Animations API 圖層旋轉；16 項以上改用序號、60 項以上改以 60 扇區分組色塊呈現（機率仍完全相同）。
- **結果票根與快速操作**：抽中後可直接一鍵「本輪暫時停用此項」避免重複抽中；桌面支援 `Ctrl / ⌘ + Enter` 快速轉盤（相容中文輸入法組字狀態）。
- **Stageshow 動態產品導覽**：頂部一鍵展開自動腳本互動示範（採 `next/dynamic` 按需載入），支援深淺色舞台切換、重播與 `prefers-reduced-motion` 靜態海報幀。

### 現代 Web 標準與無障礙（WCAG 2.2 AA）
- **原生 `<dialog>` 確認對話框**：刪除轉盤與覆蓋儲存保護皆採原生 Top Layer `<dialog>`，具備背景 `inert`、焦點限制與回傳、安全操作預設聚焦、`closedby="any"` 點擊背景關閉（含 Fallback）與 `overscroll-behavior: contain` 捲動隔離。
- **深淺色主題自適應**：透過 `<meta name="color-scheme" content="light dark">`、CSS `light-dark()` 自適應捲軸與 `matchMedia` 即時變更監聽，減少載入閃爍並同步系統外觀。
- **語意結構與觸控體驗**：頂層並列 `<header>` / `<main>` / `<footer>` 地標、鍵盤「跳至主要轉盤」Skip Link、44×44px 觸控目標、行動端 16px 防自動放大輸入框與非單靠色彩的狀態圖示（`✓` / `⟳` / `⚠`）。

> **規格與限制**：每盤最多 5,000 個選項、最多 200 個轉盤，匯入檔案上限 5 MB。盤面分組僅影響視覺，每個啟用選項的抽中機率完全相同。抽選結果僅顯示於本次頁面，不儲存永久歷史。

---

## 專案架構

```text
pick-loop/
├── app/
│   ├── layout.tsx              # 根版面配置、Metadata 與 Viewport color-scheme
│   ├── page.tsx                # 主頁面協調層（狀態串接、快捷鍵與地標結構）
│   └── globals.css             # 設計系統 Token、深淺色主題、轉盤與原生 Dialog 樣式
├── components/
│   ├── ConfirmDialog.tsx       # 原生 <dialog> 確認視窗（Top Layer + Fallback）
│   ├── TurntableStage.tsx      # 精密轉盤舞台、Web Animations 旋轉與結果票根
│   ├── WheelSidebar.tsx        # 左側轉盤清單與標籤篩選面板
│   ├── WheelEditor.tsx         # 轉盤編輯、批次貼上、搜尋與分頁選項清單
│   ├── ImportExportPanel.tsx   # TXT/JSON 匯入預覽、備份匯出與轉動時間設定
│   ├── ShowcaseDrawer.tsx      # 延遲載入的 Stageshow 互動導覽抽屜
│   └── stageshow/              # PickLoopDemo 腳本與 Stageshow 元件套件
├── lib/
│   ├── data.ts                 # 資料結構（v1）、上限常數、驗證、文字解析與無偏差隨機索引
│   ├── wheel-domain.ts         # 純函式領域模組（轉盤／選項操作、匯入匯出、旋轉幾何計算）
│   ├── storage.ts              # localStorage 讀寫適配層（支援可注入 StorageLike 測試介面）
│   └── use-pickloop-store.ts   # 防抖自動儲存（600ms）、離頁補存與損毀保護 Hook
├── tests/
│   ├── data.test.ts            # Schema 驗證、文字解析與隨機抽選測試
│   ├── wheel-domain.test.ts    # 領域操作、匯入合併、匯出與旋轉幾何測試
│   └── storage.test.ts         # 儲存讀寫與資料損毀保護測試
├── docs/
│   ├── change-log.md           # 各版本更新紀錄
│   └── plan.md                 # 專案里程碑與後續優化計畫清單
├── GLOSSARY.md                 # 專案領域術語表
└── AGENTS.md                   # AI Agent 協作規範與架構邊界說明
```

---

## 資料保存與維護

- `lib/data.ts` 與 `lib/wheel-domain.ts` 集中管理 version 1 資料格式、上限不變量、文字解析、匯入匯出與旋轉幾何。
- `lib/storage.ts` 集中讀寫 `pickloop:data`，並透過 `usePickLoopStorage` 進行 600ms 合併寫入與離開／隱藏頁面補存；資料異常時會進入本機保護模式，暫停寫入以保留原始資料。
- 瀏覽器清除網站資料或跨裝置時不會自動同步，請定期透過「匯入、匯出與設定」下載 JSON 備份。TXT 匯出不含標籤與停用狀態；JSON 僅接受 PickLoop 備份格式。

---

## 相關文件

- [更新紀錄（docs/change-log.md）](./docs/change-log.md)
- [計畫清單（docs/plan.md）](./docs/plan.md)
- [領域術語表（GLOSSARY.md）](./GLOSSARY.md)
- [Agent 開發指南（AGENTS.md）](./AGENTS.md)
- [Stageshow 導覽排練紀錄（components/stageshow/REHEARSAL.md）](./components/stageshow/REHEARSAL.md)
