# 對話生圖

## Sub-features

- 多圖對話與偏好記憶（`api/_shared/imageChatAgent.js`、`imageChatMemory.js`）
- 對話頁籤 UI

## How to get to it (user POV)

在創作頁切到對話頁籤，輸入需求後送出。

## Driving it with playwright-core

本機只能驗證頁籤可切換、輸入框可輸入；送出會打 `/api/*`，無後端回 500。

## Gotchas

- 品質行為（確認需求、上下文、回饋）屬後端：改 `imageChatAgent.js` 後用 `node --check` 與 `api/_shared/__tests__` 驗證；固定測試題見 `docs/IMAGE_CHAT_QUALITY_PLAN.md`。
