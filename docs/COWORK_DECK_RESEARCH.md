# Claude 與 Microsoft 365 Copilot 的簡報生成與單頁修改研究

> 文件狀態：研究完成，供規劃「用對話修改單頁」參考；未實機操作任何一項產品
> 建立日期：2026-12-28
> 範圍：Claude（Slides、PowerPoint 增益集、pptx skill、Cowork）與 Microsoft（Copilot Cowork、PowerPoint 內的 Copilot、Office in Copilot、Brand Kit）的簡報建立流程，以及生成後的修改方式

閱讀方式：

- 沒有特別標示的敘述都是「文件明載」，句尾附來源。
- 「推論」是本文作者的判斷，官方沒有這樣寫。
- 「查無官方資料」表示找過但沒有找到，不代表功能不存在。

## 1. 結論

1. **單頁修改已是兩家的基本功能，但說明的詳細程度差很多。** Claude 把「點選物件留言」「指定頁碼或標題」「選取投影片」都寫進文件。Microsoft 只用範例提示詞帶過，例如「this slide」「slides 4-6」。
2. **兩家都沒有保證「其他頁不變」。** 最接近的是 Claude Slides 的「is designed to change only those」，說的是設計目標。Microsoft 的文件沒有提到這件事。
3. **復原與比對是兩家文件最弱的地方。** Claude Design 明說沒有版本紀錄。Copilot Cowork 靠 OneDrive／SharePoint 的整份檔案版本。PowerPoint 內的 Copilot 找不到逐項檢視或復原的說明，Excel 版則有。
4. **品質方法最具體的公開資料是 Anthropic 的 pptx skill。** 重點是先定主題與版面，再把每頁轉成圖片檢查，修正後只重新轉換改過的頁。
5. **兩家都沒有公布做一份簡報要多久。** 不能拿官方數字證明 Copilot Cowork「比較快」。
6. **對 Pixora 的建議（推論）：** 預設只改目前這一頁，一次修改產生一個可還原的版本，其他頁的 SVG 完全不動。Pixora 每頁本來就是獨立的 SVG，可以做到比兩家文件更明確的承諾。

## 2. Claude

### 2.1 先分清楚四個東西

| 名稱 | 是什麼 | 使用者在哪裡改 |
| --- | --- | --- |
| Claude Slides | Claude 內建的簡報編輯器，可匯出 PowerPoint | Claude 的對話旁邊 |
| Claude for PowerPoint | PowerPoint 增益集 | PowerPoint 側邊欄 |
| pptx skill | 讓 Claude 用程式產生或修改 .pptx 的公開指引 | 對話中要求，再下載檔案 |
| Claude Cowork | 執行多步驟工作的模式，現已併入 Claude（[產品頁](https://claude.com/product/cowork)） | 同一個對話 |

Claude Slides 於 2026-09-16 隨 Cowork 併入 Claude 時推出（[公告](https://claude.com/resources/articles/cowork-is-now-claude)），2026-10-08 結束 beta，所有方案都能用，包含免費版（[公告](https://claude.com/resources/articles/dashboards-and-motion)）。

### 2.2 建立流程與介面

- **輸入**：在任何對話中要求，可附檔案、舊簡報，或指定設計系統（[Slides 教學](https://academy.claude.com/tutorials/using-claude-design-for-presentations-and-slide-decks)）。
- **追問與大綱**：需求很短時，Claude 可能先問幾個問題，或先給一份簡短大綱；資料充足時可能直接開始。使用者也可以要求先看大綱。這不是固定的核准步驟（同上）。
- **缺少數字時**：設計上會詢問使用者，或留下看得見的預留位置（同上）。
- **畫面**：簡報開在對話旁邊，有縮圖列、投影片、格式工具列與屬性面板，也能一次看全部頁面（[Artifacts 說明](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them)）。
- **進度**：Cowork 會顯示步驟、開啟的檔案與使用的工具（[產品頁](https://claude.com/product/cowork)）。檔案顯示在對話旁，可下載或繼續要求修改；「Manual／Auto」權限模式決定動作前是否先詢問（[Cowork 概覽](https://claude.com/docs/cowork/overview.md)）。

### 2.3 生成後的修改：Claude Slides

來源為 [Slides 教學](https://academy.claude.com/tutorials/using-claude-design-for-presentations-and-slide-decks)，另有註明者除外。

| 方式 | 怎麼指定範圍 | 適合什麼 |
| --- | --- | --- |
| 自己動手 | 點選物件、雙擊文字、拖曳、改屬性 | 小修 |
| 留言 | 開啟留言，點選圖表或文字，寫下要求，保持勾選「Send to Claude」後送出 | 一頁中的某個部分 |
| 對話 | 說出頁碼或標題 | 一頁或多頁、調整順序、整份風格 |

- 對話修改的原文是：「Say which slides you mean, by number or title, and Claude is designed to change only those.」官方範例是「Slide 4 is a wall of text. Turn it into a chart and one takeaway line.」
- 留言送出後，Claude 直接修改並在留言串回覆。文件沒有提到套用前的預覽或差異比對。
- 修改會自動儲存，沒有「儲存」按鈕。大改之前，官方建議先複製一份簡報。
- 編輯器支援復原與重做，刪除縮圖後也能復原（[Artifacts 說明](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them)）。查無官方資料說明這個復原是否涵蓋 Claude 透過對話所做的修改。
- 另有一個 beta 功能：在 artifact 內點 Claude 圖示、指向某個部分、輸入要求，Claude 會存成新版本，並可按「Undo」還原。它只開放給部分 Pro、Max、Ultra 帳號；不支援清單列出 Docs、Sheets 等，沒有列出 Slides（同上）。因此 Slides 可能支援，但這是推論。
- Claude Design 的官方建議是：局部修改用留言，結構調整用對話，簡單的視覺調整直接動手。同一頁也列出限制：還沒有版本紀錄，留言偶爾會在 Claude 讀到前消失（[Claude Design 說明](https://support.claude.com/en/articles/14604416-get-started-with-claude-design)）。這些限制寫的是 Design，是否同樣適用於 Slides，查無官方資料。

### 2.4 生成後的修改：Claude for PowerPoint

- **支援選取投影片**：「Select a slide and tell Claude what to change. Claude makes edits while preserving formatting and surrounding context.」（[增益集文件](https://claude.com/docs/office-agents/powerpoint)）
- **也知道選取的物件**：「Claude knows which slide and object you have selected」（[教學](https://academy.claude.com/tutorials/building-a-powerpoint-with-claude)）。
- **不必重做整份**：文件列出「pinpoint edits to specific slides without regenerating entire decks」。範例包含「this slide」與「slides 4 to 7」（[增益集文件](https://claude.com/docs/office-agents/powerpoint)）。
- **核准**：修改前會徵求同意，使用者可以逐項檢視，也可以讓它直接做。教學範例中，合併兩頁後會先詢問才刪除多餘的那一頁（[教學](https://academy.claude.com/tutorials/building-a-powerpoint-with-claude)）。
- **沒寫到的事**：增益集文件沒有提到 AI 修改的復原、前後對照或版本紀錄。Word 版有集中接受或拒絕追蹤修訂的功能，但那是針對 Word 的說明（[2026-12-16 公告](https://claude.com/resources/articles/claude-for-microsoft-365-enterprise)）。
- **限制**：100 頁以下運作良好，100–199 頁風險較高，200 頁以上自行承擔；官方建議一次改幾頁就好（[效能與限制](https://claude.com/docs/office-agents/performance)）。文件也不建議未經人工審閱就把成品交給客戶（[增益集文件](https://claude.com/docs/office-agents/powerpoint)）。

### 2.5 品質方法：pptx skill

來源為 [SKILL.md](https://raw.githubusercontent.com/anthropics/skills/main/skills/pptx/SKILL.md)，授權是 [Apache License 2.0](https://raw.githubusercontent.com/anthropics/skills/main/skills/pptx/LICENSE.txt)。若要直接使用原文或程式，需附上授權並標示修改；以下是摘要。

**內容**

- 一頁只講一個訊息。常見結構是先講主旨，再分段說明，最後收在結論與下一步。
- 現場簡報約每頁 1.5–2 分鐘。

**設計**

- 配色要符合主題，由一個主色占 60–70%，並重複使用一個視覺元素。
- 每頁都要有視覺元素，不要重複同一種版面。
- 同類頁面的標題位置、字型、大小要一致，圖表標籤的樣式也要一致。
- 不要在標題下加裝飾線，也不要加色條或卡片邊條。
- 標題 36–44pt、內文 14–16pt、說明文字 10–12pt，邊界至少 0.5 吋。
- 放不下時不要一直縮小字級，改為刪字、放大容器或拆頁。修改既有簡報時，沿用原本的字級。

**檢查**

1. 內容：抽出文字，檢查遺漏、錯字、順序與殘留的範本文字。
2. 檔案：用驗證程式檢查結構。若以範本為基礎，要和原檔比對。
3. 畫面：轉成 PDF 與圖片後逐頁看。先查文字溢出，再查重疊、間距、對比，並且要和同類頁面互相比較。
4. 修正後只重新轉換改過的頁，然後停止，不無限重跑。

**修改既有檔案**

- 做法是解開 .pptx、修改單一 `slideN.xml`、再打包。新增、刪除、排序要先做完，再改內容。
- 複製出來的投影片仍與原頁共用圖表，改其中一頁的圖表會影響另一頁。這是「只改一頁卻動到別頁」的具體例子。

skill 是公開的做法，不能據此認定 Claude Slides 內部完全照做（推論）。

### 2.6 輸出可編輯性

| 路徑 | 圖表 | 其他 |
| --- | --- | --- |
| Claude Slides 匯出 PowerPoint | **變成圖片** | 文字方塊、表格、圖片、背景、備忘稿可編輯；圖示與形狀變成圖片（[教學](https://academy.claude.com/tutorials/using-claude-design-for-presentations-and-slide-decks)） |
| Claude for PowerPoint | 原生、可編輯 | 讀取母片、版面、字型與配色（[文件](https://claude.com/docs/office-agents/powerpoint)） |
| pptx skill | 要求保持原生 | 只有 PowerPoint 沒有的圖表類型（如桑基圖）才用圖片（[SKILL.md](https://raw.githubusercontent.com/anthropics/skills/main/skills/pptx/SKILL.md)） |

### 2.7 速度、模型、授權與價格

- **速度**：查無官方的簡報生成時間。增益集只公布逾時上限：執行程式的步驟 90 秒，其他步驟桌面版 5 分鐘、網頁版 2 分鐘（[效能與限制](https://claude.com/docs/office-agents/performance)）。這是上限，不是平均時間。
- **模型**：增益集只提供適合 Office 工作的部分 Claude 模型，清單依組織設定而定（[增益集文件](https://claude.com/docs/office-agents/powerpoint)）。
- **免費版**：可用 Claude Slides（見 2.1），也能在對話中產生 .pptx（[檔案建立說明](https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude)）。
- **付費版**：增益集需要 Pro、Max、Team 或 Enterprise（[增益集文件](https://claude.com/docs/office-agents/powerpoint)）。產品頁列出 Pro 每月 20 美元（年繳折合 17 美元）、Max 100 美元、Ultra 200 美元（[產品頁](https://claude.com/product/cowork)）。
- **企業部署**：增益集可經由 Microsoft Foundry、Amazon Bedrock、Google Vertex AI 或 LLM gateway 部署，使用者不需要個別的 Claude 帳號（[第三方平台](https://claude.com/docs/office-agents/third-party-platforms.md)）。

## 3. Microsoft

### 3.1 先分清楚三個入口

| 入口 | 是什麼 | 狀態 |
| --- | --- | --- |
| Copilot Cowork | 執行多步驟工作，產出檔案存到 OneDrive | 2026 年 6 月正式推出（[更新紀錄](https://learn.microsoft.com/en-us/copilot/cowork/whats-new)） |
| Copilot in PowerPoint | PowerPoint 內的對話，直接修改開啟中的簡報 | 支援 Windows、Mac、網頁版（[說明](https://support.microsoft.com/en-us/powerpoint/edit-with-copilot-in-powerpoint)） |
| Office in Copilot | 在 Copilot app 內並排開啟並編輯 Office 檔案 | 2026-11-17 正式推出（[公告](https://techcommunity.microsoft.com/blog/microsoft-copilot-blog/office-at-ignite-2026-from-apps-to-agentic-system-of-work/4572226)） |

- 「Edit with Copilot」就是以前的「Agent Mode」（[Microsoft 員工文章，2026-03-25](https://techcommunity.microsoft.com/blog/drivingadoptionblog/powerpoint-edit-with-copilot-brand-kit-and-image-gen-overview--demo--march-2026-/4505685)）。
- 獨立的 PowerPoint Agent 正在併入 Copilot Chat，預計 2026 年 12 月底完成。來源是訊息中心公告 MC1536062 的[第三方鏡像](https://mc.merill.net/message/MC1536062)，未在 Microsoft 網站上核對。

### 3.2 建立流程與介面

**Copilot Cowork**（來源：[使用說明，2026-12-18](https://learn.microsoft.com/en-us/copilot/cowork/use-cowork)）

- 輸入：文字最多 250,000 字元，可附本機檔案、雲端檔案、郵件、會議與聊天。
- 追問：以選項呈現，可以按「Skip」跳過。
- 進度：右側面板有完成百分比、步驟紀錄、輸入檔案、輸出檔案、使用的 skills 與權限。執行中可以追加訊息、暫停、繼續或取消。
- 預覽：在對話旁以分割畫面開啟，可放大到全螢幕，或改用原本的應用程式開啟。
- 輸出：存在 OneDrive 的 Cowork 資料夾，也能下載。
- 計畫核准：美國政府雲（GCC）版會先顯示計畫再開始。一般版的文件沒有寫固定的計畫或大綱核准步驟。

**Copilot in PowerPoint**（來源：[建立簡報，2026 年 10 月](https://support.microsoft.com/en-gb/powerpoint/copilot/create-a-new-presentation-with-copilot-in-powerpoint)）

- 從右下角的 Copilot 圖示開啟對話，可以選模型與 Brand Kit。
- 可能追問對象、長度、範本或設計方向、圖片類型，都可以跳過。
- 這一頁沒有提到大綱核准步驟。

### 3.3 生成後的修改：Copilot Cowork

來源為 [使用說明](https://learn.microsoft.com/en-us/copilot/cowork/use-cowork)。

1. 附上 OneDrive 或 SharePoint 的 PowerPoint 檔案，用文字描述要改什麼。
2. Cowork 要求編輯權限，使用者選「Approve once」或「Always allow」。
3. 修改直接存回同一個共用檔案。
4. 在 Cowork 並排檢視並繼續編輯，或用 PowerPoint 開啟。
5. 要還原時，使用 OneDrive／SharePoint 的版本紀錄。

核准的對象是「能不能編輯這個檔案」，不是「接不接受這次的修改內容」（推論，依上述選項文字判斷）。

這份文件**沒有提到**：選取投影片或物件、限定只改某一頁、其他頁保持不變、修改前後對照、單次修改的復原。使用者可以在文字中寫頁碼，但官方沒有說明結果如何。

### 3.4 生成後的修改：Copilot in PowerPoint

- **以目前頁或頁碼指定**：官方範例有「Replace the bullet list on **this slide**…」「Make the image on **this slide** photorealistic」「Update **slides 4-6** for a UK audience」（[說明](https://support.microsoft.com/en-us/powerpoint/edit-with-copilot-in-powerpoint)）。
- **讓單頁配合整份**：另一個官方範例是「Restyle this slide to match the rest of the deck」（同上）。
- **一鍵 skills**：「Review this presentation」逐頁提出建議，由使用者檢視後套用；「Visualize this slide」把文字頁轉成一張圖片（同上）。
- **核准**：官方影片的說明文字寫道，Copilot 會「make changes directly on the slide for you to approve」（[影片，2026-07-14](https://www.youtube.com/watch?v=_UW2V3apVl8)，只讀說明，未觀看）。支援文件沒有說明核准按鈕或流程。
- **既有的 Rewrite 功能**：只能用在文字方塊，一次處理整個方塊，不能只改選取的部分文字（[FAQ](https://support.microsoft.com/en-us/powerpoint/frequently-asked-questions-about-copilot-in-powerpoint)）。
- **限制**：大型或複雜的簡報可能超出系統上限，文件沒有給頁數（[說明](https://support.microsoft.com/en-us/powerpoint/edit-with-copilot-in-powerpoint)）。
- **沒寫到的事**：上述文件沒有提到其他頁是否保持不變、修改前後對照，或復原 Copilot 的單次修改。

**可參考的 Excel 做法**：Excel 的「Review edits」會列出每次要求造成的變更，可以跳到該處，也可以「Undo this edit」或「Undo all」。變更會先套用，再讓使用者檢視（[說明](https://support.microsoft.com/en-us/excel/copilot/copilot-in-excel-review-undo)）。沒有找到 PowerPoint 的對應文件。

### 3.5 生成後的修改：Office in Copilot

- 檔案開在對話旁邊，可以繼續下提示詞，也可以直接動手編輯，並支援留言與共同編輯。對話與修改都保留在同一個檔案，不另存草稿（[2026-10-09 公告](https://techcommunity.microsoft.com/blog/microsoft-copilot-blog/introducing-office-in-the-new-microsoft-copilot-app/4561230)）。
- 檔案保留版本紀錄（同上）。
- **僅有二手來源**：可選取整個檔案或某個物件，提示框會顯示目前選取的範圍，要求只套用到該範圍（[hubsite365，2026-12-07](https://www.hubsite365.com/en-ww/crm-pages/microsoft-365-copilot-december-2026-updates-everything-new.htm)）。沒有找到 Microsoft 的說明。

### 3.6 品質方法

- **範本**：Cowork 可套用組織或個人範本，沿用配色、字型、標誌、版面與母片。文件說不會改變投影片的幾何與預留位置，只替換文字（[品牌範本](https://learn.microsoft.com/en-us/copilot/cowork/cowork-brand-templates)）。
- **範例頁比母片重要**：PowerPoint 的 Copilot 主要從範例投影片學習，官方建議準備不同內容密度的範例頁（[品牌一致性](https://support.microsoft.com/en-us/powerpoint/copilot/keep-your-presentation-on-brand-with-copilot)）。
- **Brand Kit**：包含範本、色彩、字型、標誌、圖片與品牌語氣，需要 Copilot Premium 授權（[Brand Kit](https://support.microsoft.com/en-us/microsoft-365-copilot/create-and-manage-official-brand-kits-in-the-microsoft-365-copilot-app)）。Cowork 於 2026 年 11 月開始支援（[公告](https://techcommunity.microsoft.com/blog/microsoft-copilot-blog/whats-new-in-copilot-cowork-at-ignite-2026/4572242)）。
- **畫面檢查**：Microsoft 員工的文章說 Edit with Copilot 會規劃、執行、檢查並持續自我修正（[2026-03-25](https://techcommunity.microsoft.com/blog/drivingadoptionblog/powerpoint-edit-with-copilot-brand-kit-and-image-gen-overview--demo--march-2026-/4505685)）。是否轉成圖片檢查、檢查哪些項目，查無官方資料。

### 3.7 輸出可編輯性

- Copilot 直接在 PowerPoint 內建立與修改內容，範例包含新增圖表頁與可編輯的 SmartArt 時間軸（[說明](https://support.microsoft.com/en-us/powerpoint/edit-with-copilot-in-powerpoint)）。
- 「Visualize this slide」產出的是圖片，文字不再能逐字編輯（後半句為推論）。
- Cowork 產出的圖表是否一定是原生圖表，查無官方資料。

### 3.8 速度、模型、授權與價格

- **速度**：查無官方的簡報生成時間。Cowork FAQ 只把整體任務寫成「Minutes to hours」，Copilot Chat 則是「Seconds to minutes」（[FAQ](https://learn.microsoft.com/en-us/copilot/cowork/cowork-faq)）。官方推廣頁有一則客戶案例，提到約半小時做出可用內容，但那是單一客戶的說法（[推廣頁](https://adoption.microsoft.com/en-us/copilot-in-powerpoint/)）。
- **模型**：Cowork 預設為 Auto，也可選 GPT、Claude 等模型。推理強度越高，速度越慢，用量也越多（[模型](https://learn.microsoft.com/en-us/copilot/cowork/cowork-models)）。
- **價格**：Microsoft 365 Copilot 為每人每月 30 美元、年繳，不含 Microsoft 365 本身（[美國價格頁](https://www.microsoft.com/en-us/copilot/pricing/enterprise)）。
- **Cowork 另外計費**：需要 Copilot 授權，再加上依用量計費（[開始使用](https://learn.microsoft.com/en-us/copilot/cowork/get-started)）。官方粗估中型工作為 300–700 credits，範例是一份簡報、一份 Word 與一份 Excel（[Credits Guide，2026 年 12 月，第 7 頁](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/bade/documents/products-and-services/en-us/ai/CopilotCreditsGuide.pdf)）。以同份文件的隨用隨付單價 0.01 美元換算，約 3–7 美元（換算為推論）。
- **Office in Copilot 不另計用量**：官方說建立 PowerPoint 或 Excel 已包含在 Copilot 訂閱中（[2026-11-17](https://www.microsoft.com/en-us/copilot/blog/2026/11/17/copilot-at-microsoft-ignite-expanding-whats-possible-with-intelligence-built-for-work/)）。

**沒有 Copilot 附加授權的同仁能用什麼**（[授權比較，2026-12-21](https://learn.microsoft.com/en-us/copilot/plan/copilot-overview)）

| 帳號標示 | PowerPoint 內的 Copilot | Cowork | 說明 |
| --- | --- | --- | --- |
| Copilot Chat (Basic) | 沒有 | 沒有 | 只有對話 |
| Microsoft 365 Copilot (Basic) | **有**：建立、摘要、編輯（文件舉例為加圖片、套用整份格式） | 沒有 | 受合理使用限制，只用網路資料 |
| Microsoft 365 Copilot (Premium) | 完整 | 需再開通用量計費 | 可用工作資料 |

「沒有授權」不一定等於「完全不能在 PowerPoint 用 Copilot」。同仁屬於哪一種，要看 Copilot 中名字下方的標示（[說明](https://support.microsoft.com/en-us/microsoft-365-copilot/how-copilot-chat-works-with-and-without-a-microsoft-365-copilot-license)）。合理使用限制的實際數字，官方沒有公布（[限制說明](https://support.microsoft.com/en-us/microsoft-365-copilot/limits-for-features-copilot-chat)）。

## 4. 比較表

來源見第 2、3 節。「未提及」是指讀過的官方文件沒有寫。

| 項目 | Claude Slides | Claude for PowerPoint | Copilot Cowork | Copilot in PowerPoint |
| --- | --- | --- | --- | --- |
| 對話位置 | 簡報旁邊 | 側邊欄 | 預覽旁邊 | 從右下角圖示開啟 |
| 用頁碼指定 | 有，也可用標題 | 有 | 未提及 | 有 |
| 以目前選取的投影片為範圍 | 未提及 | 有 | 未提及 | 有，範例用「this slide」 |
| 選取物件 | 有，用留言 | 有 | 未提及 | 未提及 |
| 其他頁不變 | 設計目標，非保證 | 不重做整份、保留周邊內容 | 未提及 | 未提及 |
| 套用前核准 | 未提及 | 有，可逐項檢視 | 核准檔案編輯權限 | 只有影片說明提到 |
| 前後對照 | 未提及 | 未提及 | 未提及 | 未提及 |
| 還原 | 編輯器復原；建議先複製 | 未提及 | 整份檔案的版本紀錄 | 未提及 |
| 圖表匯出後 | 圖片 | 原生 | 未提及 | 未明確說明 |
| 官方生成時間 | 無 | 無 | 只有「數分鐘到數小時」 | 無 |
| 最低門檻 | 免費版 | Pro | Copilot 授權＋用量計費 | Microsoft 365 Copilot (Basic) |

## 5. 對 Pixora「用對話修改單頁」的啟示

本節都是推論。每一點附上依據的章節。

### 5.1 Pixora 目前的條件

以下由程式碼確認（commit `a6bd9a0`）：

- **有利**：每頁 SVG 已個別存在 `deck_slide_previews`，前端也有縮圖列與選取頁面的狀態。生成提示詞已要求圖表與表格加上轉成 PowerPoint 原生物件的標記。
- **缺口一**：同一頁重寫時會覆蓋舊的 SVG，`revision` 只加一，**無法還原**。
- **缺口二**：大綱（含講者備忘稿）與設計系統只在工作執行期間存在，沒有存入資料庫。**之後要改單頁，就缺少維持風格一致的依據。**
- **缺口三**：匯出完成後，PPT Master 的工作區會刪除。修改後要重新匯出，必須先重建工作區。

因此，規劃時應先處理「保存大綱與設計系統」和「單頁版本」，再做對話介面。

### 5.2 建議採用

| 做法 | 依據 |
| --- | --- |
| **預設範圍是目前選取的頁**，並在輸入框顯示「第 4 頁」標籤。也接受使用者輸入頁碼或標題。 | Claude 增益集的選取投影片（2.4）、Claude Slides 的頁碼或標題（2.3）、Copilot 的「this slide」（3.4） |
| **由系統限制範圍，不只靠提示詞。** 工作只能寫入指定頁，其他頁的 SVG 不變。 | 兩家都沒有給保證（2.3、3.3、3.4） |
| **每次修改產生一個新版本**，提供修改前後切換與「還原這次修改」。 | Claude Design 沒有版本紀錄（2.3），Cowork 只有整份檔案版本（3.3），Excel 的逐項復原可作範例（3.4） |
| **先套用、後檢視**，並附一句修改摘要。因為能還原，不必每次先核准。 | Excel 的 Review edits（3.4） |
| **刪除、合併、影響多頁時先詢問。** | Claude 增益集刪頁前先詢問（2.4） |
| **修改時帶入設計系統、大綱與前後頁標題**，沿用原字級。放不下就刪字或建議拆頁。 | pptx skill 的一致性與字級規則（2.5） |
| **只重新檢查改過的頁**，並和同類頁面比較標題位置與圖表樣式。設定修正次數上限。 | pptx skill 的檢查方式（2.5） |
| **提供幾個建議提示詞**，例如「精簡文字」「把條列改成圖表」「調整成和其他頁一致」。 | 兩家的官方範例（2.3、2.4、3.4） |
| **缺少數字時詢問或留下明顯標記**，不要自行編造。 | Claude Slides 的做法（2.2） |
| **維持圖表與表格原生可編輯。** 這是相對於 Claude Slides 匯出的優勢。 | 匯出比較（2.6） |

### 5.3 建議的分層順序

1. **第一版**：選一頁、輸入要求、只重做該頁、保留版本、可還原、重新匯出整份 .pptx。
2. **第二版**：點選頁面中的文字或圖表後再下要求，對應 Claude 的留言修改（2.3）。
3. **之後再評估**：一次修改多頁、調整順序、整份換風格。官方也建議一次只改幾頁（2.4）。

### 5.4 不建議採用

| 做法 | 原因 |
| --- | --- |
| 把整頁轉成一張圖片 | 會失去可編輯性，與 Pixora 的定位衝突（3.7） |
| 直接覆蓋，沒有版本 | 使用者只能靠事先複製或整份還原（2.3、3.3） |
| 只核准「可以編輯檔案」 | 使用者仍不知道改了什麼（3.3） |
| 每次修改都強制核准計畫或大綱 | 兩家的一般版都沒有這樣寫，單頁修改也不需要（2.2、3.2） |
| 第一版就做多人即時編輯 | 與「改好一頁」無關；使用者下載後可在 PowerPoint 共同編輯 |
| 宣稱「和 Copilot 一樣快」或「更快」 | 沒有官方數字可以比較（2.7、3.8） |

### 5.5 同步可做的兩件事

- **先確認同仁的授權標示。** 若是 Microsoft 365 Copilot (Basic)，下載 .pptx 後可能已能在 PowerPoint 內用 Copilot 編輯（3.8）。這會影響此功能的優先順序。
- **實測比較。** 用同一份素材，在 Pixora 與 Copilot Cowork 各做一次，記錄完成時間，並測試「只改第 4 頁」時其他頁是否真的不變。官方文件無法回答這兩個問題。

## 6. 查不到或未驗證的事

1. **沒有實機操作。** 本文只依據文件，實際行為可能不同。
2. **兩家做一份簡報的官方時間**：查無官方資料。
3. **「其他頁不變」的保證**：查無官方資料。
4. **Claude Slides 的版本紀錄**，以及復原是否涵蓋 AI 的修改：查無官方資料。
5. **Copilot in PowerPoint 的核准、前後對照與單次復原流程**：支援文件未提及，只有一段影片說明提到核准。
6. **在 Copilot app 選取物件後修改**：只有二手來源。
7. **Copilot Cowork 用頁碼指定修改的效果、是否有畫面檢查、圖表是否原生**：查無官方資料。
8. **PowerPoint Agent 退場時程**：只讀到 Microsoft 公告的第三方鏡像。
9. **Microsoft 365 Copilot (Basic) 能否改單頁**：授權頁只舉例加圖片與整份格式，沒有明說單頁修改。
10. **台灣售價**：未查。文中價格都是美元公開價。
11. **影片都沒有觀看**，因此不描述畫面。找到的官方影片如下：
    - [How Copilot can create and edit your PowerPoint presentation for you](https://www.youtube.com/watch?v=_UW2V3apVl8)（Microsoft Copilot，讀了說明文字）
    - [Microsoft Copilot in PowerPoint Webinar](https://www.youtube.com/watch?v=CmqGDNRWrec)（Microsoft Copilot，只確認標題與頻道）
    - [Introducing Claude Design by Anthropic Labs](https://www.youtube.com/watch?v=t_LBECIQQqs)（Claude，只確認標題與頻道）
    - [Building a PowerPoint with Claude](https://academy.claude.com/tutorials/building-a-powerpoint-with-claude)（Anthropic 教學頁內的影片，讀了頁面文字）

## 7. 來源清單

存取日期皆為 2026-12-28。「頁面日期」取自頁面標示或文件更新時間，沒有標示者寫「未標示」。

### Anthropic

| 來源 | 頁面日期 |
| --- | --- |
| [Slides 教學](https://academy.claude.com/tutorials/using-claude-design-for-presentations-and-slide-decks) | 未標示 |
| [Artifacts 說明](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | 標示「本週更新」 |
| [Claude Design 說明](https://support.claude.com/en/articles/14604416-get-started-with-claude-design) | 標示「本週更新」 |
| [Claude for PowerPoint 文件](https://claude.com/docs/office-agents/powerpoint) | 2026-12-10 |
| [Building a PowerPoint with Claude](https://academy.claude.com/tutorials/building-a-powerpoint-with-claude) | 未標示 |
| [增益集效能與限制](https://claude.com/docs/office-agents/performance) | 2026-12-01 |
| [增益集第三方平台部署](https://claude.com/docs/office-agents/third-party-platforms.md) | 未標示 |
| [Claude for Microsoft 365 公告](https://claude.com/resources/articles/claude-for-microsoft-365-enterprise) | 2026-12-16 |
| [pptx SKILL.md](https://raw.githubusercontent.com/anthropics/skills/main/skills/pptx/SKILL.md)、[LICENSE.txt](https://raw.githubusercontent.com/anthropics/skills/main/skills/pptx/LICENSE.txt) | main 分支 |
| [Claude Cowork 產品頁](https://claude.com/product/cowork) | 未標示 |
| [Cowork 概覽](https://claude.com/docs/cowork/overview.md) | 未標示 |
| [Cowork 併入 Claude 公告](https://claude.com/resources/articles/cowork-is-now-claude) | 2026-09-16，後有更新 |
| [Slides 結束 beta 公告](https://claude.com/resources/articles/dashboards-and-motion) | 2026-10-08 |
| [檔案建立說明](https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude) | 未標示 |

### Microsoft

| 來源 | 頁面日期 |
| --- | --- |
| [使用 Copilot Cowork](https://learn.microsoft.com/en-us/copilot/cowork/use-cowork) | 2026-12-18 |
| [開始使用 Cowork](https://learn.microsoft.com/en-us/copilot/cowork/get-started) | 2026-12-18 |
| [Cowork FAQ](https://learn.microsoft.com/en-us/copilot/cowork/cowork-faq) | 2026-12-25 |
| [Cowork 模型](https://learn.microsoft.com/en-us/copilot/cowork/cowork-models) | 2026-12-25 |
| [Cowork 更新紀錄](https://learn.microsoft.com/en-us/copilot/cowork/whats-new) | 2026-12-25 |
| [Cowork 品牌範本](https://learn.microsoft.com/en-us/copilot/cowork/cowork-brand-templates) | 2026-11-03 |
| [Cowork Ignite 公告](https://techcommunity.microsoft.com/blog/microsoft-copilot-blog/whats-new-in-copilot-cowork-at-ignite-2026/4572242) | 2026-11-17 |
| [Edit with Copilot in PowerPoint](https://support.microsoft.com/en-us/powerpoint/edit-with-copilot-in-powerpoint) | 2026 年 10 月 |
| [用 Copilot 建立簡報](https://support.microsoft.com/en-gb/powerpoint/copilot/create-a-new-presentation-with-copilot-in-powerpoint) | 2026 年 10 月 |
| [Copilot in PowerPoint FAQ](https://support.microsoft.com/en-us/powerpoint/frequently-asked-questions-about-copilot-in-powerpoint) | 未標示 |
| [讓簡報符合品牌](https://support.microsoft.com/en-us/powerpoint/copilot/keep-your-presentation-on-brand-with-copilot) | 2026 年 11 月 |
| [Brand Kit](https://support.microsoft.com/en-us/microsoft-365-copilot/create-and-manage-official-brand-kits-in-the-microsoft-365-copilot-app) | 2026 年 10 月 |
| [Edit with Copilot 說明文章](https://techcommunity.microsoft.com/blog/drivingadoptionblog/powerpoint-edit-with-copilot-brand-kit-and-image-gen-overview--demo--march-2026-/4505685) | 2026-03-25 |
| [Copilot in Excel 檢視與復原](https://support.microsoft.com/en-us/excel/copilot/copilot-in-excel-review-undo) | 未標示 |
| [Office in Copilot 公告](https://techcommunity.microsoft.com/blog/microsoft-copilot-blog/introducing-office-in-the-new-microsoft-copilot-app/4561230) | 2026-10-09 |
| [Office at Ignite 公告](https://techcommunity.microsoft.com/blog/microsoft-copilot-blog/office-at-ignite-2026-from-apps-to-agentic-system-of-work/4572226) | 2026-11-17 |
| [Copilot at Ignite](https://www.microsoft.com/en-us/copilot/blog/2026/11/17/copilot-at-microsoft-ignite-expanding-whats-possible-with-intelligence-built-for-work/) | 2026-11-17 |
| [Copilot 授權比較](https://learn.microsoft.com/en-us/copilot/plan/copilot-overview) | 2026-12-21 |
| [有無授權的差異](https://support.microsoft.com/en-us/microsoft-365-copilot/how-copilot-chat-works-with-and-without-a-microsoft-365-copilot-license) | 未標示 |
| [合理使用限制](https://support.microsoft.com/en-us/microsoft-365-copilot/limits-for-features-copilot-chat) | 未標示 |
| [企業版價格](https://www.microsoft.com/en-us/copilot/pricing/enterprise) | 未標示 |
| [Copilot Credits Guide](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/bade/documents/products-and-services/en-us/ai/CopilotCreditsGuide.pdf) | 2026 年 12 月 |
| [Copilot in PowerPoint 推廣頁](https://adoption.microsoft.com/en-us/copilot-in-powerpoint/) | 未標示 |

### 非一手來源

| 來源 | 用途 | 頁面日期 |
| --- | --- | --- |
| [MC1536062 鏡像](https://mc.merill.net/message/MC1536062) | PowerPoint Agent 併入 Copilot Chat | 2026-11-03 |
| [hubsite365](https://www.hubsite365.com/en-ww/crm-pages/microsoft-365-copilot-december-2026-updates-everything-new.htm) | 在 Copilot app 選取物件後修改 | 2026-12-07 |
