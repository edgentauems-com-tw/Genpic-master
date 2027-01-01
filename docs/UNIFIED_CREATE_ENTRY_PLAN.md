# Pixora 創作入口合併與工作介面分層統一計畫（圖片／簡報／影片）

> 狀態：已依原型 A「直寫對話」實作，採用 A1 跨模式歷史側欄。這份計畫取代 `docs/DECK_CHAT_PLAN.md` 裡「簡報維持獨立入口」與「簡報桌面工作區採固定雙欄或比例側欄」的既有假設。

## 結論與範圍

把「對話創作」「文件創作」「影片創作」三個分頁合併成一個「工作室」分頁。首頁放單一置中開始畫面，上方用「圖片／簡報／影片」chip 讓使用者明確選擇模式。

**合併入口與導覽，並同步進行「工作介面分層統一」（Tier 1 外殼與漸進展開畫布＋Tier 2 對話語彙）**，讓使用者在「工作室」內切換三種模式時，擁有完全一致的空間結構、操作位置與對話手感；**三種後端**（圖片對話 SSE agent、簡報對話佇列＋提案確認、影片分鏡 agent）、資料表、API 以及各模式的領域畫布內容與專屬輸入設定都維持獨立，不抽成單一萬能工作區。

已確認的決定：

| 議題 | 決定 | 原因 |
| --- | --- | --- |
| 分流方式 | 使用者明確選擇模式 chip，不由 AI 猜測後自動送出 | 影片和簡報成本高，猜錯的代價大；主流工具也以明確選擇為主、自動判斷為輔 |
| 預設模式 | 上次使用的模式（存在 `localStorage`）；上次是影片但帳號沒開通，就改選圖片 | 常用者不用每次重選 |
| 近期紀錄／歷史側欄 | **A1 跨模式統合可收合左側欄**：頂部「＋新創作」＋模式篩選（全部／圖片／簡報／影片），合併列出圖片對話、影片創作與目前進行中的簡報。開始頁與簡報／影片單欄對話可固定側欄；圖片對話與開啟畫布時改用浮動層。開始頁保留各模式專屬探索 | 不用先切模式就能找舊紀錄，也不會擠壓置中的圖片對話或畫布 |
| 快速創作 | 維持獨立分頁 | 它是表單流程，不是對話 |
| 分頁名稱 | 「工作室」 | 涵蓋三種模式 |
| 工作介面統一範圍 | 分層統一：納入 **Tier 1（外殼、左側歷史欄、開始頁、Header、手機 Portal、畫布外框）＋Tier 2（捲動與泡泡、錯誤橫幅、輸入框外殼、簡報手機預覽層）**；保留 **Tier 3（領域畫布與輸入設定）** 特化 | 同分頁內切換模式會放大現有外殼與對話語彙的割裂；分層統一兼顧一致性與最簡實作 |
| 桌面畫布展開策略 | 開始頁 → 置中單欄 `max-w-3xl` → `400px + 1fr` 雙欄畫布。圖片在對話內顯示，手動開啟畫布；簡報與影片生成時自動展開 | 閱讀圖片不需切換版面，保留簡報與影片專屬的工作區 |

導覽從 5 個分頁變成 3 個：**快速創作｜工作室｜素材中心**。

## 主流工具的做法

截至 2026 年 12 月的查核結果。各產品介面會因帳號、地區與分批推出而不同。

| 工具 | 模式入口 | 明確選擇或自動判斷 | 來源 |
| --- | --- | --- | --- |
| OpenAI Codex | 獨立 App，依專案分 thread；雲端任務也能在網頁、手機使用 | 可指定 skill，也可交給 Codex 自動挑 | [Codex app](https://openai.com/index/introducing-the-codex-app/)、[ChatGPT and Codex](https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex) |
| Grok | Think／DeepSearch 為明確選項；Imagine 有獨立入口 `grok.com/imagine`；Studio 在對話旁開文件 | 明確選擇；同一串對話可從圖片接續成影片 | [xAI launch](https://x.ai/news/grok-3)、[Imagine review](https://www.ai-toolbox.co/grok-management-and-productivity/how-to-use-grok-imagine-2026)、[TechCrunch](https://techcrunch.com/2025/04/15/grok-gains-a-canvas-like-tool-for-creating-docs-and-apps/) |
| Kimi | 首頁快捷入口 Deep Research／Slides／Docs／Build；`+` 開 Swarm；Slides、Docs 有獨立網址 | 一般 Agent 自動呼叫工具，快捷入口則是明確選擇 | [Agent](https://www.kimi.ai/help/agent/agent-overview)、[Docs](https://www.kimi.ai/help/docs-and-sheets/docs-and-sheets-overview)、[Slides](https://www.kimi.ai/help/slides/ppt-overview) |
| ChatGPT | 輸入框 `+` 選單、`/指令`、側欄 Images | 兩者並用；Deep research 先提出計畫再執行 | [Images](https://help.openai.com/en/articles/11084440-images-in-chatgpt)、[Deep research](https://help.openai.com/en/articles/10500283-deep-research-in-chatgpt) |
| Gemini | 輸入框工具選單（Canvas、Deep Research）；側欄另有圖片、影片入口 | 兩者並用；Android 可直接在主對話產生影片並跨回合修改 | [Canvas](https://support.google.com/gemini/answer/16047321?hl=en)、[Research](https://support.google.com/gemini/answer/15719111?hl=en)、[Video](https://support.google.com/gemini/answer/16126339?hl=en&co=GENIE.Platform%3DAndroid) |
| Claude | 對話中產出 Artifact，或在輸入框選 Output 範本 | 以自動判斷為主 | [Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) |
| Manus | 一般任務自動帶入工具；Slides 可明確指定；影片有獨立 Studio | 兩者並用 | [Slides](https://manus.im/blog/manus-ppt-slides)、[Projects](https://manus.im/blog/manus-projects)、[Studio](https://manus.im/blog/introducing-manus-2-0) |
| Genspark | 首頁 Super Agent 輸入框，旁邊有 AI Image、AI Slides 入口 | 明確選擇；專案開始後模式鎖定，要換模式得另開專案；Slides 先出大綱再確認 | [Super Agent](https://www.genspark.ai/helpcenter/super-agent)、[AI Image](https://www.genspark.ai/helpcenter/ai-image)、[AI Slides](https://www.genspark.ai/helpcenter/ai-slides) |

無法從官方來源確認的項目：Grok 目前的模式選單名稱與 chip 能否移除、Kimi 跨模式歷史紀錄與對話中切換、Perplexity Labs 目前的名稱。OpenAI 已在 2026-04-26 停止 Sora 網頁與 App（[公告](https://help.openai.com/en/articles/20001152)）。

### 共通模式與 Pixora 的取捨

1. **一個輸入區＋看得到的模式快捷鍵**（Kimi、Genspark）：採用，做成 chip。
2. **明確選擇為主，自動判斷只當建議**：採用明確選擇；暫不做 AI 建議模式，避免送出前多一次 LLM 等待與成本。
3. **「選了什麼模式」和「工作執行狀態」分開顯示**：模式切換放開始頁與對話欄 Header，執行狀態維持各工作區既有進度 UI。
4. **先對話，再按需求展開右側畫布**：圖片直接在對話中閱讀，點開後才分欄；簡報和影片開始製作時自動分欄。畫布展開時收合左側欄。
5. **跨模式統合左側歷史欄**（ChatGPT、Kimi、Genspark）：採用 A1。在左側欄用模式圖示統合圖片、簡報與影片紀錄，點擊直接切入該模式與該創作。
6. **簡報先提案再確認**：Pixora 已經這樣做，不變；提案大綱留在寬敞單欄對話裡閱讀與確認，按下「一鍵生成」後展開右側畫布。
7. **入口與工作區外殼統一、後端分離，換模式就是換一份創作**（Genspark）：採用。切換 chip 或 menu 不會把對話內容搬到另一個模式。

## 現況與依據

- `src/InfographicGenerator.jsx:520-526` 定義 5 個分頁；`activeTab` 是元件內狀態，路由只有 `/`、`/library`、`/admin`（`src/App.jsx`）。
- **歷史資料擁有層級**：`InfographicGenerator.jsx:110,172` 已在上層持有 `videoSessions`（`useVideoSessions`）與 `imageChat`（`useImageChat`），僅 `useDeckChat`（`src/hooks/useDeckChat.js`）目前掛在 `PptMasterStudio.jsx:20` 內部且無 `enabled` 參數、掛載即以 6 秒（進行中 1.8 秒）輪詢。`api/_shared/deckChats.js:35-55` 回傳 `{ id, revision, versionId, proposal, turns, jobs }`，前端可直接推導標題（`version.deck_title || proposal.snapshot.outline.title || turns[0].text || turns[0].file_name`）與最新時間戳（`jobs[0].created_at` / `turns.at(-1).created_at`），不需改動後端 API。
- **既有歷史 UI**：`src/components/chat/ChatHistory.jsx` 目前只被 `ChatWorkspace` 與 `VideoWorkspace` 用作右上角下拉選單；改為統一左側欄後可直接移除，不保留重複入口。
- **外層容器與畫布外框不一致**：`InfographicGenerator.jsx:699-725` 對簡報套 `px-4 py-3 lg:px-8`、對影片套 `p-3 lg:px-8 lg:py-4`、對圖片不包外層改由 `ChatWorkspace.jsx:239` 內部設 `lg:px-2 lg:pb-2`。右側畫布外框分歧為：圖片貼邊 `border-l` 無圓角點陣、簡報 `rounded-2xl border bg-card/35` 無點陣、影片 `rounded-2xl border bg-card` 點陣。
- **開始畫面結構不一致**：
  - 圖片：`ChatWorkspace` 在沒有開啟對話時顯示置中 `ChatStartView`（`max-w-3xl`、`pt-[8svh] lg:pt-[14svh]`、標題「今天想做一張什麼樣的圖？」＋輸入框＋近期作品）。送出走 `useImageChat.send`。
  - 簡報：`PptMasterStudio`（`src/components/create/PptMasterStudio.jsx:115-155`）目前沒有獨立置中開始頁，而是把左對齊的 `DeckChatWelcome` 嵌在 `MessageScroller` 內、頂部常駐底線 Header、輸入框釘在最底部；每位使用者只有一串目前的簡報對話（`api/_shared/deckChats.js` 的 `is_current`），送出走 `useDeckChat.send`。若直接沿用，切 chip 時輸入框會上下跳動。
  - 影片：`VideoWorkspace`（`src/components/video/VideoWorkspace.jsx:888`）一開始就是 400px 對話欄＋右側「分鏡會出現在這裡」空畫布，沒有置中開始畫面。創作紀錄由 `useVideoSessions` 管理，可多份；送出走 `useVideoStoryboard.draft`／`fromScript` 或 `useVideoGeneration.submit`。
- **對話欄 Header、手機操作列與結果層不一致**：
  - 圖片使用 `mobileHeaderActions` Portal（`ChatWorkspace.jsx:132-182`）將操作放入 `AppHeader`，手機結果用 `MobileResultView`（右側滑入＋`useHistoryLayer`）。
  - 簡報與影片都沒有接 `mobileHeaderActions` Portal，手機畫面各自多出一列第二層 Header；簡報 Header 採文字按鈕與 `size-8` 方形刪除鈕，手機預覽用 `Dialog` 硬改滿版（`PptMasterStudio.jsx:163`），沒有 `useHistoryLayer` 返回鍵層；影片分鏡用 `StoryboardSheet`（可拖曳半展開 bottom sheet＋`useHistoryLayer`）。
- **對話語彙與輸入框外殼不一致**：
  - 圖片與簡報皆使用 `MessageScroller`、`Message`、`Bubble` 與 `InputGroup`，但泡泡樣式不同（圖片 `variant="secondary" rounded-lg`，簡報 `variant="tinted" rounded-2xl rounded-br-md`＋助理名稱），輸入框圓角與送出鈕也不同（`rounded-3xl` 黑底 `size-9` vs `rounded-2xl` 藍底 `size-10`）。
  - 影片手寫 `overflow-y-auto`（`VideoWorkspace.jsx:941`）、手寫 `UserBubble`（`bg-primary/10`）、手寫 `rounded-[22px]` 輸入框與 `h-[34px] rounded-[11px]` 矩形按鈕。
- `ImagePreview` 同時被「快速創作」（`InfographicGenerator.jsx:642`）與圖片對話（`ChatWorkspace.jsx:97`）共用；在對話模式新增畫布收合控制時不可影響快速創作的固定預覽區。
- 直接切到影片分頁的地方：圖片轉影片（`InfographicGenerator.jsx:496-502`）、素材中心開啟影片紀錄與影片庫的「開始影片創作」（`InfographicGenerator.jsx:782-796`）。
- 素材中心的來源標籤定義在 `src/lib/historySource.js`（「對話創作」「影片創作」，註解對應 `api/_shared/historySource.js`）。

## 設計

### 狀態與導覽

- `InfographicGenerator` 移除 `chat`、`video`、`document` 三個 tab id，改成一個 `create`，再加上 `createMode`（`'image' | 'deck' | 'video'`）。
- `createMode` 存在 `localStorage`；讀到 `video` 但 `profile.videoEnabled` 為 false 時改用 `image`。
- 所有原本 `setActiveTab('video')` 的地方改成切到 `create` 並設定 `createMode = 'video'`。
- `imageChat` 的 `enabled` 條件由 `activeTab === 'chat'` 改為 `activeTab === 'create'`；`useDeckChat` 補上 `{ enabled, poll }` 選項並抬升至「工作室」容器層（切進 `create` 分頁時讀取一次目前簡報供左側欄顯示，僅在 `createMode === 'deck'` 或 `pending` 為真時持續輪詢，同時確保切模式再切回不會中斷簡報輪詢）。
- `InfographicGenerator` 傳給「工作室」分頁統一的 `isMobileLayout` 與 `mobileHeaderActions`，並由單一外層容器控制頁面邊距（不再為三個模式寫三套不同 padding）。

### 跨模式統合可收合左側欄（`CreateHistorySidebar`，A1）

新增 `src/components/create/CreateHistorySidebar.jsx`，作為整個「工作室」分頁共用的歷史紀錄與新創作入口，取代原本分散在圖片／影片 Header 的 `ChatHistory` 下拉選單：

- **結構**：
  - 頂部：**「＋ 新創作」**按鈕＋收合側欄按鈕（`PanelLeftClose`）。
  - 篩選列：精簡篩選 chip（`全部`／`圖片`／`簡報`／`影片`，影片在 `videoEnabled` 時顯示）。
  - 列表項目：每列顯示模式 icon（圖片／簡報／影片）、單行截斷標題、更新時間，以及進行中狀態指示（若有背景生成工作）；目前開啟項目套用選取樣式與 `aria-current="true"`。
- **資料合併與分頁（純前端、不改後端 API）**：
  - **圖片**：來自 `imageChat.chats`（`id`, `title`, `updatedAt`）。
  - **影片**：來自 `videoSessions.items`（`id`, `title`, `updatedAt`）。
  - **簡報**：當 `deckChat.chat` 含有 `turns`、`jobs` 或 `proposal` 時產生 1 筆進行中項目，標題取 `version.deck_title || proposal.snapshot.outline.title || turns[0].text || turns[0].file_name || "簡報對話"`，時間戳取最新 `job.created_at` 或 `turn.created_at`。
  - **排序與載入更多**：「全部」視圖將已載入項目依 `updatedAt` 降冪合併顯示；切到「圖片」或「影片」篩選時可呼叫各自原本的 `loadMore` 分頁載入（或在「全部」底部對仍有 `hasMore` 的來源補載入）。
- **點擊行為**：
  - 點擊任一項目：切換 `createMode` 並開啟對應對話／紀錄（圖片呼叫 `imageChat.openChat(id)`、影片呼叫 `videoSessions.open(id)`、簡報切至 `deck` 顯示目前簡報）；若當時為浮動層或手機抽屜，選取後自動關閉。
  - 點擊 **「＋ 新創作」**：
    - 目前為圖片或影片：呼叫 `imageChat.startNewChat()` 或 `videoSessions.startNew()` 回到開始畫面。
    - 目前為簡報且尚無內容：維持簡報開始畫面；若目前簡報已有內容，則切回開始畫面（預設選回上次非簡報模式或圖片，**不默默清空**目前唯一簡報對話；使用者要覆蓋重開簡報時仍走簡報內的「開始新對話」確認對話框）。
- **展開／收合規則（避免三欄擠壓）**：
  - **桌面（`lg` 以上）— 開始頁與簡報／影片單欄對話**：左側欄預設展開，使用者可手動收合並記住偏好（`localStorage`）。圖片對話一律使用浮動層，不覆寫這項偏好。
  - **桌面（`lg` 以上）— 階段 3（右側畫布展開）**：左側欄**自動收合**，確保主畫面只留兩欄（`400px` 對話＋`1fr` 畫布）。左上角保留展開鈕（`PanelLeftOpen`），點擊後以**非阻斷式浮動層（Overlay，無暗幕 scrim、帶陰影與點擊外部／Esc 關閉）**展開，不擠壓畫布。
  - **手機（`< lg`）**：預設收合；從 `AppHeader` 的 `mobileHeaderActions` 點擊歷史按鈕後，以左側滑入抽屜呈現（接 `useHistoryLayer` 支援系統返回鍵與焦點還原）。

### 模式切換元件

新增 `src/components/create/CreateModeSwitch.jsx`，有兩種樣式：

- `chips`：開始畫面用，標題下方三個 chip（影片只在 `videoEnabled` 時出現），使用 `aria-pressed`、`press-feedback` 與 `focus-visible`。
- `menu`：工作中用，放在各工作區對話欄 Header 左側（緊鄰展開左側欄鈕；手機放在 `mobileHeaderActions` 更多選單或標題旁），顯示目前模式的 icon＋文字，點開選另一種。

以 `modeSwitch` ReactNode prop（或 `{ start, inline }`）傳進三個工作區，由工作區決定放在開始畫面或 Header，不讓工作區直接依賴 `InfographicGenerator` 的 tab 狀態。

### 三階段統一生命週期與漸進展開畫布

三個工作區統一走同一套三階段版面流轉（桌面 `lg` 以上；手機永遠維持單欄＋覆蓋層）：

1. **階段 1｜開始畫面（Empty / Start View）**：左側歷史欄預設展開＋右側置中開始畫面（`CreateStartShell`）。
2. **階段 2｜單欄對話（Single-Column Chat）**：置中單欄對話流（`max-w-3xl`），不顯示空白畫布。圖片的生成進度、作品、說明與逐圖操作都在訊息內。
3. **階段 3｜畫布工作區（Split Canvas Workspace）**：開啟圖片預覽，或開始製作／載入已有產物的簡報與影片時，桌面收合左側歷史欄並展開 **`lg:grid-cols-[400px_minmax(0,1fr)]`** 雙欄。

#### 各模式「展開畫布」觸發時機

| 模式 | 開始畫面條件 (`isStart`) | 維持單欄對話的時候 | 展開右側畫布的時機 |
| --- | --- | --- | --- |
| **圖片** | `!chat.chat && messages.length === 0 && !isLoadingChat` | 預設單欄，包含生圖、修圖與還原舊對話 | 點對話內的作品或「查看圖片」 |
| **簡報** | `!loading && !chat?.turns.length && !working && !version && !proposal` | 討論需求、追問、檢閱逐頁大綱或批次變更提案（`DeckChatProposal`） | 按下確認進入生成中（`working`）或已有完成版本（`version`） |
| **影片** | `!sessions.activeId && thread.length === 0 && !board && !pending` | 尚無分鏡與影片任務的純對話狀態 | 按下「生成分鏡」（進入 `drafting` 擬稿骨架或已有 `board`）或按下「直接生成」（`videos.turns.length > 0`） |

#### 畫布展開、收合與重開規則

- **自動展開**：只適用於簡報、影片開始生成或載入已有產物的紀錄。圖片切換對話時回到單欄。
- **手動收合（Agency）**：三種模式的桌面畫布右上角統一提供「收合畫布」圖示按鈕（`X` 或收合 icon，附 `aria-label`）。收合後回到寬敞單欄 `max-w-3xl`；`ImagePreview` 透過可選 `onClose` prop 支援此按鈕，不影響「快速創作」的固定預覽區。
- **隨時重開**：點對話欄右上角的預覽按鈕或對話中的作品即可重開畫布。圖片在新一輪生成時保持使用者選擇的開合狀態。
- **簡報生成中畫布顯示**：簡報於首次生成（尚無 `version` 但 `working` 進行中）展開畫布時，右側畫布顯示 `DeckProgress`；已有 `version` 時顯示 `DeckSidebar`（若同時在編修中，於畫布頂部或對話保持清楚的進度與「停止追蹤」控制）。

### Tier 1：統一外殼（共用輕量版面原語，不綁業務邏輯）

新增極輕量的版面元件（建議放在 `src/components/create/`）：

- **`CreateStartShell`**：負責開始畫面的捲動容器、`max-w-3xl`、`pt-[8svh] lg:pt-[14svh]`、統一標題「今天想創作什麼？」、`modeSwitch`（chips）、輸入框插槽、下方探索區插槽，以及桌面左上角「展開左側欄」鈕（側欄收合時顯示）與右上角浮動工具插槽（如圖片的偏好記憶）。
  - **圖片**：`ChatStartView` 改包 `CreateStartShell`，下方維持「我的近期作品」圖片瀑布流（用於視覺挑圖接續修改，與左側文字紀錄互補）。
  - **簡報**：無回合時改用 `CreateStartShell` 呈現開始畫面（隱藏對話 Header），把「專案進度／提案簡報／教學簡報」建議範例改為輸入框下方的起始建議區；移除 `DeckChatWelcome` 原本嵌在 `MessageScroller` 內的左對齊歡迎區塊。
  - **影片**：新增 `VideoStartView` 包 `CreateStartShell`，抽出可重用的影片輸入框（保留 `initialSource` 首影格預覽）；創作文字紀錄改由左側欄承載，開始頁下方僅保留近期成品影片（若有）以供快速重播，不重複列文字清單。
- **`CreateWorkspaceShell`**：統一三個工作區進入對話後的外層邊距（如 `px-3 pb-3 pt-1 lg:px-6 lg:pb-4 lg:pt-2`）、單欄 `max-w-3xl` 與雙欄 `lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-4` 切換，以及統一的右側畫布外框（`rounded-2xl border border-border bg-card bg-dot-grid bg-size-[20px_20px] overflow-hidden`）。
- **統一對話欄 Header（桌面）與 `mobileHeaderActions` Portal（手機）**：
  - 桌面左側為創作紀錄與模式切換，中間顯示標題與儲存狀態，右側為「⋯」和預覽按鈕。新對話、圖片偏好記憶、刪除／清除集中在「⋯」，破壞性操作以分隔線區隔並保留確認流程。
  - 手機版三模式透過 `mobileHeaderActions` Portal 掛進 `AppHeader` 右側，依序為創作紀錄、模式切換、「⋯」和預覽。

### Tier 2：統一對話語彙與手機覆蓋層

- **統一捲動與訊息泡泡**：
  - `VideoWorkspace` 移除手寫 `overflow-y-auto`、`threadEndRef` 與 `UserBubble`，改用共用的 `MessageScrollerProvider`（`defaultScrollPosition="last-anchor"`）＋ `MessageScroller` ＋ `Message` ＋ `Bubble`；同步獲得回到底部按鈕與一致的閱讀捲動行為。
  - 三個模式的使用者訊息都使用靠右的 `Bubble variant="muted"` 圓角泡泡。圖片回覆以大圖、說明和小型操作列呈現；有多張圖時，下載與編輯操作各自對應該圖。
  - 助理訊息統一維持左側無泡泡 Markdown／卡片呈現；錯誤提示統一使用帶 `AlertCircle` 的圓角橫幅樣式（取代簡報純文字 `<p role="alert">`）。
- **統一輸入框外殼（保留領域控制）**：
  - 三個模式的輸入框統一基於 `InputGroup`、一致外框圓角（`rounded-3xl`）、`bg-card`、一致 focus 陰影與內距字級。
  - 圖片與簡報共用 `CreateComposerField`。開始頁保留展開的工具列；對話中改為可增高的單列輸入框，附件與選取內容放上方，左側「＋」、右側送出／停止。圖片的比例、圖中文字、用途與品質集中在「圖片設定」。
  - 影片輸入框改以 `InputGroup` 重組外觀，對齊圓角與設定 chip 視覺語言；初稿階段保留首影格按鈕與「直接生成／生成分鏡 ▾」雙主動作（領域任務所需），進入 `revising`（分鏡修改對話）時右側改為與圖片／簡報一致的圓形 `ArrowUp` 送出鈕。
- **統一手機結果覆蓋層**：
  - 簡報手機版「投影片預覽」由 `Dialog`（`PptMasterStudio.jsx:163`）改用既有 `MobileResultView`（右側滑入全螢幕＋`ArrowLeft` 返回＋`useHistoryLayer` 支援系統返回鍵與焦點還原），與圖片模式完全一致。
  - 影片分鏡維持 `StoryboardSheet`（可拖曳半展開／全展開 bottom sheet＋慣性投影與 rubber-banding），影片播放維持全螢幕播放器。

### 刻意保留的差異（Tier 3）

- **右側畫布內容**：圖片為 `ImagePreview`（單圖、版本列、精確遮罩編輯）、簡報為 `DeckSidebar` / `DeckSlideStack`（多頁堆疊、單頁選取、版本還原、PPTX 下載）、影片為 `StoryboardBoard` / `SegmentedPlayer` / `SegmentGrid`（分鏡時間軸、角色與音訊、分段生成與成片播放）。
- **各模式專屬輸入控制**：圖片（比例／文字語言／用途／品質／風格／範本／附圖）、簡報（50 MB 參考文件與已選投影片標籤）、影片（首尾影格、影片模型、秒數／比例／畫質／原生音訊、分鏡方式選單）。
- **歷史資料模型**：圖片與影片支援多份分頁紀錄；簡報維持每人一串目前對話（`is_current`）與單對話內多版本（由左側欄統一以進行中項目呈現，未來若後端新增多簡報對話不需重構側欄 UI）。

### 切換規則

- 切換 chip 或 menu 只改前端 `createMode` 狀態，不刪除、不取代任何後端對話；點擊左側欄紀錄會自動切至該項目所屬的 `createMode` 並載入對應創作。
- 各模式的「新對話／新的影片創作／清除對話」按鈕與確認對話框行為不變；左側欄「＋新創作」絕不未經確認就清空目前進行中的簡報對話。
- 從圖片轉成影片時，切至 `create`＋`createMode = 'video'`，影片開始畫面直接顯示帶進來的起始畫格（`initialSource`）。

### UI/UX 細節與動態規格

| 元素 / 位置 | 行為與規格 | 設計原則 |
| --- | --- | --- |
| `CreateModeSwitch` (`chips`) | 使用 `.press-feedback`（`:active { transform: scale(0.98) }`、`120ms var(--ease-out)`），hover 遵循既有 `@media (hover: hover) and (pointer: fine)` | **Feedback**（**Press / Tap feedback**），高頻操作保持克制 |
| `CreateModeSwitch` (`menu`) | 下拉選單以 **Origin-aware animation** 從觸發鈕縮放進場（`opacity: 0; scale(0.95)` → settled，進場 `200ms var(--ease-emphasized)`、離場 `150ms var(--ease-exit)`） | **Spatial consistency**，錨定觸發點而非從中央彈出 |
| `CreateHistorySidebar`（浮動層與手機抽屜開合） | 左進左出對稱 **Slide in**：`transform: translateX(-100%)` → `0`，進場 `250ms var(--ease-emphasized)`、離場 `150ms var(--ease-exit)`（同 `OVERLAY_ENTER`／`OVERLAY_EXIT`）；桌面畫布展開時採非阻斷浮動層（無暗幕 scrim），手機抽屜帶暗幕與 `useHistoryLayer`；`prefers-reduced-motion: reduce` 改 `200ms ease` **Crossfade** | **Spatial consistency** 與 Apple **Materials & depth**（不阻斷桌面創作流） |
| 桌面右側畫布展開（`CreateWorkspaceShell`） | 單欄 → 雙欄時直接切換 grid 結構並自動收合左側欄，僅對右側畫布以 compositor 屬性進場（`opacity: 0; translateX(16px)` → settled、`250ms var(--ease-emphasized)`）；`prefers-reduced-motion: reduce` 改 `200ms ease` **Crossfade** | **Preventing a jarring change**（**Slide in** + **Fade in**），避免同時補間左欄與右欄寬度造成 **Layout thrashing** |
| 簡報手機投影片預覽 | 改由 `MobileResultView` 承載，沿用 `OVERLAY_ENTER`（`250ms [0.22, 1, 0.36, 1]`）右側 **Slide in** 與 `OVERLAY_EXIT`（`150ms [0.4, 0, 0.2, 1]`）對稱退場 | 與圖片結果頁一致的 **Wayfinding** 與對稱路徑 |

**刻意不做動畫的項目（避免拖慢日常操作）**：
- 切換圖片／簡報／影片模式時的整頁內容切換（高頻操作，直接切換，不加滑動或 layout morph）。
- 畫布展開時自動收合左側欄、以及對話欄從 `max-w-3xl` 變為 `400px` 的寬度動畫（會造成每幀文字重排掉幀）。
- 從歷史紀錄切換已含產物的對話時重播畫布展開動畫，或左側欄與訊息串重新播放 **Stagger**。

## 實作待辦

1. **create-mode-state**：更新 `InfographicGenerator` 的分頁定義（`general`／`create`／`library`）、`createMode` 與 `localStorage`、單一「工作室」外層容器與所有 `setActiveTab('video')` 呼叫點；`imageChat` 改為 `enabled: activeTab === 'create'`；為 `useDeckChat` 增加 `{ enabled, poll }` 並抬升至「工作室」容器層，同時傳遞 `isMobileLayout` 與 `mobileHeaderActions`。
2. **shared-shells-and-sidebar**：新增 `CreateModeSwitch`（`chips`、`menu`）、`CreateHistorySidebar`（A1 跨模式統合可收合左側欄：全部／模式篩選、「＋新創作」、畫布展開自動收合、桌面浮動層與手機 `useHistoryLayer` 左側抽屜）、`CreateStartShell` 與 `CreateWorkspaceShell`（三階段漸進展開、統一圓角點陣畫布外框與收合／重開）。移除已由左側欄取代的 `src/components/chat/ChatHistory.jsx`。
3. **image-workspace-unify**：
   - `ChatStartView` 接入 `CreateStartShell` 與 `modeSwitch`（統一標題「今天想創作什麼？」），保留近期圖片瀑布流。
   - `ChatWorkspace` 使用 `CreateWorkspaceShell`，設定 `autoOpen: false`，作品與進度留在對話中，按需開啟畫布。快速創作的固定預覽不變。
   - `ChatThread` 使用者泡泡改齊 `Bubble variant="tinted" rounded-2xl rounded-br-md`；確認 `ChatComposer` 維持 `InputGroup` 統一外殼基準。
4. **deck-workspace-unify**：
   - `PptMasterStudio` 改接收抬升後的 `deckChat` prop；無回合時改用 `CreateStartShell` 呈現置中開始頁（建議範例放輸入框下方，移除嵌入捲動區的 `DeckChatWelcome`）。
   - 接入 `CreateWorkspaceShell`：提案與討論期維持 `max-w-3xl` 單欄，進入 `working` 或已有 `version` 時自動展開 `400px + 1fr` 畫布並連動收合左側欄（`working` 且尚無 `version` 時於畫布呈現 `DeckProgress`），可收合與重開。
   - 對話欄 Header 改齊左側展開側欄鈕＋`modeSwitch (menu)`、右側 `size-9 rounded-full` 圖示鈕，手機操作接入 `mobileHeaderActions` Portal；錯誤提示改用一致橫幅。
   - `DeckChatComposer` 外框圓角與送出鈕對齊統一基準；手機預覽由 `Dialog` 改用 `MobileResultView`（含 `useHistoryLayer`）。
5. **video-workspace-unify**：
   - 新增 `VideoStartView`（使用 `CreateStartShell`，抽出可重用輸入框並保留 `initialSource` 首影格顯示，移除與左側欄重複的文字創作清單）。
   - `VideoWorkspace` 接入 `CreateWorkspaceShell`（`drafting || board || videos.turns.length > 0` 展開右側畫布並連動收合左側欄，移除空白「分鏡會出現在這裡」佔位與舊 `ChatHistory` 下拉選單）；對話欄 Header 接入左側欄切換鈕與 `modeSwitch (menu)`，手機操作接入 `mobileHeaderActions` Portal。
   - 訊息區由手寫 `overflow-y-auto` / `UserBubble` 遷移至共用 `MessageScroller` + `Message` + `Bubble (tinted, rounded-2xl rounded-br-md)`。
   - 輸入框改以 `InputGroup` 統一外殼語言（初稿保留首影格與雙主動作，`revising` 對齊圓形送出鈕）。
6. **labels-docs**：更新 `src/lib/historySource.js`（並核對 `api/_shared/historySource.js`）的來源名稱與 chip 一致；更新 `.github/copilot-instructions.md` 的版面、左側歷史欄與漸進展開畫布描述、更新 `verify-pixora` skill 的分頁名稱；在 `docs/DECK_CHAT_PLAN.md` 標註入口與桌面版面已由本文件取代。
7. **tests**：更新 `AppHeader`、`InfographicGenerator`（`initialTab`）、`ChatWorkspace`、`PptMasterStudio`、`VideoWorkspace` 測試；新增 `CreateModeSwitch`、`CreateHistorySidebar`（跨模式排序、篩選、點擊切模式、畫布展開自動收合與浮動層開合、簡報「＋新創作」不誤刪）、三階段漸進展開／收合重開與手機 `mobileHeaderActions` / `MobileResultView` 測試（元件測試皆加 `afterEach(cleanup)`）。
8. **verify**：執行 `corepack pnpm lint`、`corepack pnpm exec vitest run`、`corepack pnpm build`；用 `verify-pixora` 在桌面（含 `1024px` 與 `1440px`）與手機寬度驗證開始頁、圖片對話單欄與手動預覽、簡報／影片的自動展開、浮動紀錄與跨模式切換。

## 風險與待驗證

- 抬升 `useDeckChat` 並加入 `{ enabled, poll }` 後，需確認在非 `create` 分頁不發無謂請求，且在簡報規劃或生成中切到其他模式時仍持續輪詢並在切回時直接還原進度與畫布展開。
- 影片工作進行中切走再切回，`VideoWorkspace` 要從 `useVideoSessions` 正確還原狀態與畫布展開與否。
- `CreateHistorySidebar` 跨模式清單在「全部」視圖的分頁與載入狀態需處理三個來源載入速度不同步的情形，不可讓單一來源載入失敗阻斷其他兩個模式的歷史顯示。
- 左側欄「＋新創作」在簡報已有內容時需避免靜默覆蓋目前唯一簡報對話，同時提供明確路徑回到開始頁建立圖片／影片或經確認後重開簡報。
- `VideoWorkspace` 遷移至 `MessageScroller` 後，需驗證 `StoryboardProgress` 更新、串流分鏡卡片與新增 `VideoTurn` 的捲動錨點行為不退化，且不強拉正在翻閱舊訊息的使用者。
- `ImagePreview` 新增可選 `onClose` 後，需確認「快速創作」（`general` 分頁）與手機 `MobileResultView` 不會出現多餘關閉鈕。
- 簡報手機預覽與手機歷史抽屜接上 `useHistoryLayer` 後，需驗證層級堆疊（`pixoraLayerDepth`）、系統返回鍵、Esc 與關閉後焦點還原。
- 影片 `InputGroup` 輸入框在開始頁／單欄（`max-w-3xl`）與雙欄（`400px`）兩種寬度下，首影格、模型／設定 chip 與雙主按鈕換行皆不擁擠或截斷。
- 不在本次範圍：AI 依提示建議模式、簡報後端多對話資料表擴充、圖片對話內直接呼叫簡報或影片的 handoff 工具。
