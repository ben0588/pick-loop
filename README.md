# PickLoop 轉轉樂

選不出來，就轉一下。免費免登入的線上轉盤與轉轉樂抽籤工具。

以 Next.js 16 + React 19 + TypeScript 打造的單頁隨機轉盤，所有資料保存於本機瀏覽器，無需帳號或後端伺服器。

---

## 本機執行

需要 **Node.js 20.9** 以上版本。

```sh
npm install
npm run dev
```

啟動後開啟 `http://localhost:3001`（開發腳本預設使用 3001 埠）。Windows PowerShell 若限制執行 `npm.ps1`，請改用 `npm.cmd`。

> 開發模式（`npm run dev`）會自動啟用頂部 **4 版本 UI/UX 動畫配色切換列** 與 **3 種設定介面樣式切換列**；執行 `npm run build` 建置正式版時，所有開發工具會於編譯期自動 tree-shake 移除，僅保留正式版「派對遊樂」體驗。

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
- **多轉盤管理**：支援建立、改名、切換與刪除轉盤（右上角刪除圖示按鈕搭配原生二次確認視窗與復原提示）。
- **彈性新增選項**：支援 Enter 逐項新增、多行批次貼上（可選單行核取方塊切換逗號／頓號／Tab 分隔與自動去重）、即時預覽與略過空白。
- **高效清單與細節設定**：支援單筆改名／停用／刪除、編輯彈窗設定選項註解文字與外部連結（另開新分頁／複製連結）、一鍵「全部啟用／全部停用」、超過 8 項自動顯示即時搜尋列（可搜名稱與註解），以及每頁 50 項分頁。
- **匯入分析與全部備份**：設定頁支援點選或拖曳上傳 `.json` / `.txt` 檔案，上傳後自動與現有轉盤比對分析（數量、同名轉盤與上限），並以彈窗由使用者選擇「單純加入」或「覆蓋全部轉盤」；匯出精簡為單一「匯出全部轉盤（JSON）」按鈕，完整保留所有轉盤、停用狀態與註解連結。

### 派對遊樂轉盤舞台與抽選機制
- **公平隨機演算法**：使用 `crypto.getRandomValues` 拒絕採樣（Rejection Sampling）確保無偏差等機率抽選。
- **派對遊樂（Carnival Pop）正式版視覺與物理**：奶油暖底搭珊瑚紅與寶石藍雙焦點、6 色高明度糖果扇區（淺／深雙模式皆通過 WCAG 2.2 AA 檢核）、立體觸感按壓主按鈕、`-13°` 蓄力起步＋尾段 `+2.6°` 撞釘微過衝歸位、即時指針撥動、Canvas 2D「星火盛典」雙波 3D 翻轉彩帶與 Web Audio 即時合成撥針／揭曉音效；16 項以上改用序號、60 項以上改以 60 扇區分組色塊呈現（機率仍完全相同）。
- **專注模式與快捷操作**：於轉盤卡片左上側可一鍵切換「專注模式」收合左側編輯欄並放大置中轉盤；點擊中央「轉」軸心或按 `Ctrl / ⌘ + Enter`（相容中文輸入法組字狀態）即可開轉；抽中後會於結果卡顯示註解文字與右下角「連結／複製」操作，誤刪選項／轉盤、全部停用或匯入覆蓋亦提供復原提示列。

### 現代 Web 標準、行動 RWD 與無障礙（WCAG 2.2 AA）
- **原生 `<dialog>` 確認視窗與滑出設定抽屜**：刪除轉盤、覆蓋儲存保護與設定抽屜皆採原生 Top Layer `<dialog>`，具備背景 `inert`、焦點限制與回傳、`closedby="any"` 點擊背景關閉（含 Fallback）與 `overscroll-behavior: contain` 捲動隔離。
- **深淺模式與零 FOUC 首屏同步**：頁首一鍵切換淺色／深色外觀，搭配首屏同步腳本、CSS `light-dark()` 與 Windows 高對比模式（`forced-colors`）支援；全站 4 套設計版本 × 深淺色皆由 `tests/palette-contrast.test.ts` 自動驗證對比度。
- **行動裝置優先 RWD（320px–1440px）**：轉盤容器自適應滿版不溢位、首屏完整容納轉盤＋結果卡＋主按鈕、全觸控按鈕 ≥ 44×44px、行動端輸入框 `16px` 防 iOS 自動放大、抽屜與頁尾支援 `100dvh` 與 `env(safe-area-inset-bottom)` 安全區，並將 `:hover` 動效限定於 `@media (hover: hover) and (pointer: fine)`。
- **SEO 與作者資訊**：前置高搜尋量標題（`線上轉盤・轉轉樂免費隨機抽籤工具 | PickLoop`）、內建 `WebApplication` 與 `FAQPage` JSON-LD 結構化資料、PWA Manifest、Sitemap、Robots，並於 Footer 附上作者 GitHub 主頁連結（`https://github.com/ben0588`）。

> **規格與限制**：每盤最多 5,000 個選項、最多 200 個轉盤，匯入檔案上限 5 MB。盤面分組僅影響視覺，每個啟用選項的抽中機率完全相同。抽選結果僅顯示於本次頁面，不儲存永久歷史。

---

## 專案架構

```text
pick-loop/
├── app/
│   ├── layout.tsx              # 根版面配置、SEO Metadata、JSON-LD 與防 FOUC 首屏腳本
│   ├── page.tsx                # 主頁面協調層（狀態串接、專注模式、復原快照與地標結構）
│   ├── globals.css             # 設計系統 Token、4 套設計版本、轉盤特效、行動 RWD 與原生 Dialog 樣式
│   ├── manifest.ts             # PWA Manifest 設定
│   ├── robots.ts / sitemap.ts  # 搜尋引擎索引設定
│   └── icon.svg                # 向量圖示
├── components/
│   ├── BrandLogo.tsx           # 品牌向量標誌
│   ├── ConfirmDialog.tsx       # 原生 <dialog> 確認視窗（Top Layer + Fallback）
│   ├── CopyLinkButton.tsx      # 非同步剪貼簿複製按鈕（支援純圖示與狀態氣泡）
│   ├── ImportAnalysisDialog.tsx# 原生 <dialog> 匯入檔案比對分析與覆蓋／加入決策視窗
│   ├── OptionEditDialog.tsx    # 原生 <dialog> 選項細節編輯視窗（註解與外部連結）
│   ├── TurntableStage.tsx      # 轉盤舞台、左側專注模式鈕、版本旋轉物理、指針撥動節奏與結果票根
│   ├── TurntableCanvasFx.tsx   # 高幀率 Canvas 2D 彩帶、極光與煙火慶祝特效層
│   ├── SettingsExperience.tsx  # 正式版右側滑出設定抽屜（音效開關、JSON/TXT 上傳匯入與全部 JSON 備份）
│   ├── UndoToast.tsx           # 無障礙復原提示列（ariaNotify + Live Region）
│   ├── WheelSidebar.tsx        # 左側轉盤清單面板
│   ├── WheelEditor.tsx         # 轉盤編輯、刪除確認按鈕、批次貼上、搜尋與分頁選項清單
│   └── dev/DevWorkbench.tsx    # 僅開發模式載入的 4 版本 Tab 切換列與 3 種設定介面預覽工具
├── lib/
│   ├── data.ts                 # 資料結構（v1）、上限常數、驗證、文字解析與無偏差隨機索引
│   ├── wheel-domain.ts         # 純函式領域模組（轉盤／選項操作、匯入匯出、旋轉幾何計算）
│   ├── preferences.ts          # 深淺外觀、4 套設計版本（含旋轉物理）、特效與專注模式偏好讀寫
│   ├── seo.ts                  # SEO 常數、FAQ 內容、作者 GitHub 與 JSON-LD 產生器
│   ├── turntable-audio.ts      # 純 Web Audio API 即時合成撥針與揭曉音效
│   ├── storage.ts              # localStorage 讀寫適配層（支援可注入 StorageLike 測試介面）
│   └── use-pickloop-store.ts   # 防抖自動儲存（600ms）、離頁補存與損毀保護 Hook
├── tests/
│   ├── data.test.ts            # Schema 驗證、文字解析與隨機抽選測試
│   ├── wheel-domain.test.ts    # 領域操作、匯入合併、匯出與旋轉幾何測試
│   ├── storage.test.ts         # 儲存讀寫與資料損毀保護測試
│   ├── preferences.test.ts     # 外觀、設計版本、特效、音效與專注模式偏好讀寫測試
│   ├── palette-contrast.test.ts# 全站 4 套設計版本 × 深淺色 WCAG 2.2 AA 自動對比度測試
│   └── seo.test.ts             # SEO Metadata、JSON-LD 與作者 GitHub 驗證測試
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
- 瀏覽器清除網站資料或跨裝置時不會自動同步，請定期透過「設定」下載全部轉盤 JSON 備份；JSON 僅接受 PickLoop v1 備份格式，匯入亦支援純文字 TXT 清單。

---

## 相關文件

- [更新紀錄（docs/change-log.md）](./docs/change-log.md)
- [計畫清單（docs/plan.md）](./docs/plan.md)
- [領域術語表（GLOSSARY.md）](./GLOSSARY.md)
- [Agent 開發指南（AGENTS.md）](./AGENTS.md)
