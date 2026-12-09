# 轉個念 · PickLoop

選不出來，就轉個念。

Next.js + TypeScript 單頁選擇轉盤，資料保存在瀏覽器，無需帳號或後端。

## 本機執行

需要 Node.js 20.9 以上版本。

```sh
npm install
npm run dev
```

開啟 http://localhost:3000。Windows PowerShell 如限制執行 npm.ps1，請使用 `npm.cmd`。

```sh
npm test
npm run typecheck
npm run build
npm start
```

## 第一版功能

- 多轉盤的建立、改名、複製與刪除；多標籤分類與篩選。
- Enter 逐項新增、多行貼上、逗號／頓號／Tab 分隔、TXT／JSON 檔案匯入。
- 貼上預覽、略過空白、可選移除重複；編輯、刪除、暫時停用選項。
- 檔案匯入前確認，可建立新轉盤或合併至目前轉盤；JSON 保留停用狀態，建立新轉盤時也還原轉動時間設定。
- JSON 匯出全部或目前轉盤，TXT 匯出目前轉盤所有選項。
- localStorage 自動保存，600ms 合併寫入，離開／隱藏頁面時補存；資料讀取異常時保留原資料並暫停寫入。
- 等機率抽選，Web Animations API 圖層旋轉，支援減少動畫偏好。
- 16 個以上選項改用序號，60 個以上以分組色塊呈現；選項清單每頁 50 項。
- 桌面左右、手機上下排版，支援系統深淺色。

每盤最多 5,000 個選項、最多 200 個轉盤，匯入檔案上限 5 MB。盤面分組僅影響視覺，每個啟用選項的機率相同。結果僅在本次頁面顯示，不儲存歷史。

## 資料與維護

`lib/data.ts` 定義 version 1 資料格式、驗證、文字解析及抽選；`lib/storage.ts` 集中讀寫 `pickloop:data`，未來可在此加入版本遷移或切換 IndexedDB。瀏覽器清除網站資料或使用不同裝置時不會同步，請定期匯出 JSON 備份。TXT 不保留標籤與停用設定；JSON 僅接受 PickLoop 完整備份格式。

## 第二版優化（v0.2.0 · UI/UX + Frontend Design + Stageshow）

- **精密轉盤舞台與讀數設計**：外圈刻度環（Calibration Bezel）、寶石軸心指針、等寬數值（Tabular Numerals）與結果票根區（支援抽中後一鍵「本輪暫時停用此項」）。
- **Stageshow 動態產品導覽舞台**：整合 `components/stageshow/PickLoopDemo.tsx` 與 `kit/`，支援頂部一鍵展開自動腳本演示（輸入選項 → 加入清單 → 轉動轉盤 → 衛星結果卡落定）、深淺色舞台切換、重播與 `prefers-reduced-motion` 靜態海報幀。
- **操作台與無障礙強化（WCAG 2.2 AA）**：
  - 完整定義 6 種互動狀態、44×44px 觸控目標、4.5:1 以上對比度與非單靠色彩的狀態圖示（`✓` / `⟳` / `⚠`）。
  - 選項清單支援一鍵「全部啟用／全部停用」、超過 8 項時自動顯示即時搜尋列，並支援 `Escape` 關閉管理選單或提示訊息。
