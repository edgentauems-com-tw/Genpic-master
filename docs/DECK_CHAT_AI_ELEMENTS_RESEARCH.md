# 簡報對話的 shadcn AI Elements 評估

**建議先改善生成進度，再整理提案確認和附件狀態。** 保留置中的主對話、手動開啟成品，以及 16:9 投影片直向捲動的版面。以下是尚未實作的介面提案。

## 優先採用

| 模式 | 建議用法 | 現有接點與限制 |
| --- | --- | --- |
| [Trace](https://ui.shadcn.com/docs/components/radix/trace)／[Plan](https://ui.shadcn.com/docs/ai-elements/radix/plan) | 在對話中用「正在設計 · 已完成 3／8 頁」這類單行摘要呈現生成進度；展開後才顯示逐頁與各階段的進度。 | 以 `DeckProgress` 和 `DeckTimeline` 接收的伺服器事件為準，保留失敗、略過和可離開頁面的提示。不要把待確認的大綱當成生成步驟，也不呈現模型內部推理。 |
| [Confirmation](https://ui.shadcn.com/docs/ai-elements/radix/confirmation) | 統一「確認並生成／確認套用」與「取消提案」的區域，使動作和後果一目了然。 | 借用確認卡的組合方式，保留 `DeckChatProposal` 的逐頁大綱、變更摘要與 `useDeckChat` 的既有確認流程。官方的 AI SDK 工具核准範例不是本產品的提案契約。 |
| [Attachment](https://ui.shadcn.com/docs/components/radix/attachment) | 已送出訊息的參考文件也改用 Attachment，與輸入框的檔名標籤一致。 | 輸入框已改用 Attachment；`DeckChatThread` 仍在訊息泡泡內自行繪製檔名。沿用檔案驗證與重試。未提供可驗證的上傳進度時，不顯示百分比；只在確知文件進入處理時才顯示處理中。 |

## 已完成的遷移

簡報對話與對話創作已從 AI SDK Elements 改用 shadcn 官方元件：`Message`、`Bubble`、`Attachment`、`Message Scroller`（`src/components/ui/`），輸入框直接組合 `InputGroup`，建議改為一列 `Button`，進行中文字改用 `shadcn/tailwind.css` 的 `shimmer` utility。`use-stick-to-bottom` 與 `src/components/ai-elements/` 已移除。

- **改善的是捲動位置。** 遷移前在桌面 1440×800 送出 4 頁大綱後，剛送出的使用者訊息完全在可視範圍外，大綱卡片頂端約 87px 也被捲出。現在使用者訊息設為 `scrollAnchor`，新的一輪停在可視範圍上方並保留前一則約 64px；重新開啟對話時以 `last-anchor` 停在最後一輪。
- **未採用官方 Item 的 `content-visibility: auto`。** 首次 layout 時項目以 10rem 佔位，`last-anchor` 會誤判最後一輪放得下而停在最上方。
- **專案色彩變數是 HSL 分量**，`Bubble` 的任意色值改讀 Tailwind 的 `--color-*`。本機 `Button` 沒有 `icon-sm`／`icon-xs`，相關元件以 class 指定尺寸。
- **簡報的提案、進度與成品卡放在最後一輪的捲動項目內。** 新的一輪才會是最後一個 anchor；捲動容器也依對話 id 重新掛載。

## 暫不採用或例外

- **不直接套用 [Checkpoint](https://ui.shadcn.com/docs/ai-elements/radix/checkpoint)。** 官方範例的還原會截斷後續訊息；`DeckSidebar` 的還原只切換簡報版本，不應刪除對話。
- **等資料契約就緒再評估 [Questionnaire](https://ui.shadcn.com/docs/components/radix/questionnaire) 和 [Sources](https://ui.shadcn.com/docs/ai-elements/radix/sources)。** 目前釐清問題以自由文字回覆；不要從文字猜選項，也不要把「附了參考文件」當成「某頁確實引用該文件」。有結構化問題或可驗證的來源資料後再接入。

第一步只改生成進度的呈現，沿用既有工作狀態與事件，並驗證收合後仍能辨識目前階段、頁數、失敗與可否離開頁面。
