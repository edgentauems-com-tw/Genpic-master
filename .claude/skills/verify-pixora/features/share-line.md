# 分享到 LINE

## Sub-features

- 分享鈕與 LINE 綁定對話框（`src/components/share/ShareToLineButton.jsx`、`LineSettings.jsx`）

## How to get to it (user POV)

結果預覽出現後按分享。未綁定開啟綁定對話框；已綁定時旁邊有「管理 LINE 綁定」齒輪鈕。

## Driving it with playwright-core

需要生成結果才會出現分享鈕，本機無後端無法產生，改用元件測試：`corepack pnpm exec vitest run src/components/share/__tests__/ShareToLineButton.test.jsx`。

## Gotchas

- 設定頁已移除，LINE 綁定只在此對話框。
