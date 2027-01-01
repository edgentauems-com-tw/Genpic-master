# 對話生圖

## Sub-features

- 多圖對話與偏好記憶（`api/_shared/imageChatAgent.js`、`imageChatMemory.js`）
- 「工作室」下的圖片模式、共用創作紀錄與手動開啟的畫布

## How to get to it (user POV)

切到「工作室」，在模式切換中選「圖片」，輸入需求後送出。手機先點「開啟選單」進入「工作室」。

## Driving it with playwright-core

以 Playwright 攔截 `/api/image-chats` 與圖像工作端點。確認新生圖、修圖和開啟舊對話都預設單欄，進度與作品直接顯示在訊息裡。點作品或「查看圖片」才開啟桌面畫布／手機全螢幕預覽。檢查「更多對話選項」、各張圖的「更多圖片選項」與輸入框的「圖片設定」。若未模擬 API，送出需要本機後端。

## Gotchas

- 品質行為（確認需求、上下文、回饋）屬後端：改 `imageChatAgent.js` 後用 `node --check` 與 `api/_shared/__tests__` 驗證；固定測試題見 `docs/IMAGE_CHAT_QUALITY_PLAN.md`。
