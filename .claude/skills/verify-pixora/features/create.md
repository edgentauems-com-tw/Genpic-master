# 創作頁（一般生成）

## Sub-features

- 提示詞輸入、畫面用途、附件、風格（`ScriptEditor.jsx`）
- 輸出設定與生成列（`GenerateBar.jsx`）
- 結果預覽（`ImagePreview.jsx`）

## How to get to it (user POV)

開啟 `/`。Bypass 模式直接進入創作頁；`lg`（1024px）以上為 60/40 兩欄，以下為手機版面與底部導覽。

## Driving it with playwright-core

`scripts/verify-create.mjs` 涵蓋輸入提示詞、桌面與手機截圖、橫向溢出檢查。檢查生成鈕用 `page.getByRole("button", { name: /生成/ })`，提示詞為空時應為 disabled。

## Gotchas

- 無後端時顯示「Request failed: 500」橫幅，屬預期。
- 實際生成回 202 與 `jobId`，需要後端，本機無法驗證。
