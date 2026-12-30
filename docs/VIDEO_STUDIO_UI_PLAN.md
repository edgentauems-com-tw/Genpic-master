# 影片創作 Studio UI/UX 重構提案

> 文件狀態：探索提案（尚未開始實作；待拍板最終版面方案）  
> 建立日期：2026-12-01  
> 適用範圍：`src/components/video/`、`src/hooks/useVideoStoryboard.js`、`src/InfographicGenerator.jsx`（影片創作分頁）  
> 前置文件：[VIDEO_STORYBOARD_AGENT_PLAN.md](./VIDEO_STORYBOARD_AGENT_PLAN.md)、[VIDEO_AUDIO_AND_CHARACTER_GEN_PLAN.md](./VIDEO_AUDIO_AND_CHARACTER_GEN_PLAN.md)、[UI_IMPROVEMENT_PLAN.md](./UI_IMPROVEMENT_PLAN.md)

## 1. 背景與目標

「影片創作」已完成分鏡 agent、結構化分鏡、腳本／文件匯入、首影格鎖定、角色一致性、中文旁白與配樂混音、多段生成與成片合成等核心能力。隨著參數與軌道數量成長，現有的對話＋表單介面開始出現視覺與操作瓶頸。

本次探索目標有二：

1. **轉型為 Studio 級工作區**：讓創作者像在專業剪輯與導演台一樣，以「畫面監看＋時間軸節奏＋聚焦檢查器」工作，不再滑動冗長表單。
2. **保留並強化 AI 原生創作 DNA**：不淪為傳統非線性剪輯軟體（NLE）；自然語言導演對話、鏡頭級 `@第N幕` 修改、AI 重寫與文件轉分鏡仍是整個工作區的一等公民。

## 2. 現況診斷（實碼盤點）

檢視 `VideoWorkspace.jsx`、`StoryboardBoard.jsx`、`StoryboardTimeline.jsx`、`AudioTimeline.jsx` 與 `useVideoStoryboard.js` 後，歸納出五個核心體驗斷裂點：

| # | 問題 | 現況與檔案位置 | 影響 |
| --- | --- | --- | --- |
| 1 | **表單過長、分鏡被推下首屏** | `StoryboardBoard.jsx` 將 `GlobalCard`、`AudioCard` 垂直堆疊在 `ShotCard` 上方 | 首屏 60% 以上是設定卡片，使用者無法一眼看見畫面與鏡頭節奏 |
| 2 | **預覽與編修互斥** | `VideoWorkspace.jsx` 透過 `showBoard` 在 `StoryboardBoard` 與 `SegmentGrid`／`SegmentedPlayer` 間互斥切換 | 檢視成片或分段時無法對照分鏡設定；編輯分鏡時看不到對應成片 |
| 3 | **時間軸各自為政** | `StoryboardTimeline.jsx` 只呈現分鏡膠片條；`AudioTimeline.jsx` 藏在 `AudioCard` 內呈現配樂壓低曲線 | 無法在同一時間軸對照「畫面分鏡、中文旁白、配樂壓低」的節奏關係 |
| 4 | **AI 對話與分鏡缺乏視覺錨定** | `useVideoStoryboard.js` 的 `revise({ instruction, shotIds })` 已支援單幕修訂，但對話輸入框沒有鏡頭鎖定 UI | 使用者必須反覆手打「幫我改第 2 幕…」，AI 協作感與分鏡操作脫鉤 |
| 5 | **對話欄固定佔寬且無收合機制** | `VideoWorkspace.jsx` 採固定 `lg:grid-cols-[400px_minmax(0,1fr)]` | 多幕長片編修時，右側無法釋放更多空間給監看舞台與時間軸 |

## 3. 已確認的設計方向與邊界

經由產品方向確認，本次 Studio 重構鎖定以下原則：

### 3.1 視覺與色彩策略

- **跟隨全站淺／深色主題**：工作區外框、工具列、AI 側欄、檢查器與時間軸維持 Pixora 既有語意色票（`tokens.css` 與 `src/index.css`），維持「對話創作／文件創作／影片創作」跨分頁一致感。
- **中央電影監看舞台（Cinema Stage）採中性深色框**：比照專業影音監看標準，舞台區採中性深灰黑底（例如 `#101318`），確保 16:9 首影格、畫面文字、字幕與成片色彩判斷不受周遭介面干擾。

### 3.2 完整 AI Studio DNA（四大必備能力）

1. **鏡頭級上下文綁定（`@第N幕`）**：點擊時間軸或分鏡卡選中任一幕時，左側 AI 導演輸入框自動帶入 `@第N幕` 目標標籤（可點 `×` 切回「全片」），並提供情境快捷建議（如「改特寫」「強化動作」「精簡旁白」），直接串接既有 `revise({ instruction, shotIds })`，**無需更動後端 API**。
2. **生成前即時舞台預演**：在真正花費額度生成影片前，舞台即時渲染該幕的 16:9 畫幅構圖、首影格或靜態上傳圖、景別／角度／運鏡 HUD 膠囊、動作摘要、畫面文字（後製疊字）與中文字幕樣式；右側檢查器修改後零延遲反映於舞台。
3. **統一舞台模式切換**：在同一個 Cinema Stage 頂部提供 `分鏡預覽` / `分段網格` / `成片播放` 三段切換，保留時間軸與檢查器脈絡，不再整頁蓋掉工作區。
4. **可收合 AI 導演側欄**：預設展開左側 AI 導演對話流；使用者需要最大畫布空間時可一鍵收合，並在舞台底部自動浮出精簡「AI 快捷指令列」，不中斷對話式編修。

### 3.3 裝置切分與相容策略

- 維持既有的 `lg`（`1024px`、`MOBILE_LAYOUT_QUERY`）桌機／手機切分，不新增平板專屬變體。
- **桌機版（`>=1024px`）**：全面重構為 Studio 工作區，並移除舊版垂直表單堆疊的 `StoryboardBoard` 實作（不保留向後相容包裝）。
- **手機版（`<1024px`）**：維持既有 `StoryboardSheet.jsx` 抽屜互動，僅同步對齊視覺色票、狀態標示與 `storyboardActions.js` 動作契約。

## 4. 三套 Studio 版面探索方案

### 方案 A｜經典 Director's Studio（三欄舞台＋底部三軌時間軸＋右側檢查器）

```text
+---------------------------------------------------------------------------------+
| [≡ AI導演] 專案標題 · 5 幕 · 43 秒 [狀態]      模型 · 5段合成  [預覽] [重擬] [生成] |
+------------------+----------------------------------------+---------------------+
|  AI 導演 (可收合) |  [分鏡預覽 | 分段網格 | 成片播放]        | [本幕|全片|角色|聲音] |
|  · 對話歷史       |  +----------------------------------+  |                     |
|  · 分鏡卡片       |  |      深色 16:9 Cinema Stage      |  |  聚焦單幕設定：      |
|  · 上一版成片     |  |   鏡頭 HUD / 首影格 / 畫面文字 /  |  |  · 動態 / 靜態圖幕   |
|                  |  |            中文字幕預覽           |  |  · 景別 / 角度 / 運鏡 |
|                  |  +----------------------------------+  |  · 秒數與場景轉換     |
|                  |  [上一幕][預演本片][下一幕] 00:00/00:43 |  |  · 動作 / 旁白 / 疊字 |
|                  +----------------------------------------+  |  · 首影格與參考圖    |
| [@第1幕] 快捷建議 |  畫面分鏡 | [1][2][3][4][5]            |                     |
| [告訴 AI 怎麼調…] |  旁白字幕 | [====][====][====][===]    |  送出摘要與沿用說明   |
|                  |  配樂壓低 | ~~\_/~~\_/~~\_/~~\_/~~     |                     |
+------------------+----------------------------------------+---------------------+
```

- **優點**：最符合業界專業影音工作台直覺（監看、時間軸、屬性檢查器各司其職），長片（5 幕以上）的節奏、旁白長度與配樂壓低一目了然；不需上下捲動即可同時看舞台與調參數。
- **取捨**：資訊密度較高，對 1280px 以下筆電螢幕需審慎控管側欄寬度（建議 AI 欄 `300px`、檢查器 `300px`，或支援單邊收合）。

### 方案 B｜視覺分鏡板 Studio（16:9 分鏡卡畫板＋底部精簡 Dock＋滑出式檢查器）

```text
+---------------------------------------------------------------------------------+
| [≡ AI導演] 專案標題 · 5 幕 · 43 秒 [狀態]            [全片] [角色] [聲音] [生成]  |
+------------------+--------------------------------------------------------------+
|  AI 導演 (可收合) |  [分鏡總覽 | 分段網格 | 成片播放]               [+ 新增分鏡]   |
|  · 對話歷史       |  +----------------+  +----------------+  +----------------+  |
|  · 分鏡卡片       |  | 16:9 第1幕預覽 |  | 16:9 第2幕預覽 |  | 16:9 第3幕預覽 |  |
|                  |  | 運鏡·9秒·字幕  |  | 運鏡·8秒·字幕  |  | 運鏡·9秒·字幕  |  |
|                  |  +----------------+  +----------------+  +----------------+  |
|                  |  +----------------+  +----------------+  (雙擊或點編輯滑出    |
|                  |  | 16:9 第4幕預覽 |  | 16:9 第5幕預覽 |   右側檢查器抽屜)    |
|                  |  +----------------+  +----------------+                      |
| [@第1幕] 快捷建議 +--------------------------------------------------------------+
| [告訴 AI 怎麼調…] |  精簡音軌與字幕 Dock：配樂名稱 · 旁白開關 · 字幕樣式 · 00:43  |
+------------------+--------------------------------------------------------------+
```

- **優點**：畫布開闊、視覺負擔最低，適合快速檢視全片分鏡連貫性與比較各幕首影格，學習曲線最平緩。
- **取捨**：缺少固定時間軸，不易直觀對照各幕秒數比例與配樂壓低曲線；細調多幕參數時需頻繁開關檢查器抽屜。

### 方案 C｜漸進式 AI 啟動台 → 展開 Studio（建議整合方向）

- **階段 1（空專案／開案態）**：與「對話創作」一致的置中 AI 啟動台——聚焦於單一導演輸入框、範例提示詞、四種入口（文字提案、匯入腳本、拖放文件轉分鏡、參考首影格），下方以精簡網格列出近期影片專案。
- **階段 2（編修／生成態）**：一旦分鏡建立或開啟既有專案，立即無縫展開為 **方案 A（經典三欄 Studio）** 或 **方案 B（視覺分鏡板）**，並在頂部舞台列保留模式切換。
- **優點**：新使用者零壓迫感、強烈保留 AI-first 創作入口；進入分鏡編修後立刻獲得完整 Studio 掌控力。

### 三方案比較矩陣

| 評估維度 | 方案 A（經典三欄） | 方案 B（視覺分鏡板） | 方案 C（啟動台 → Studio） |
| --- | --- | --- | --- |
| 初次開啟親和力（AI DNA） | 中 | 高 | **最高** |
| 長片節奏與音畫同步掌控度 | **最高** | 中 | 依展開目標（搭 A 最高） |
| 1280px 筆電螢幕餘裕 | 中（需可收合側欄） | **高** | 高（開案置中、編修可收合） |
| 同時檢視所有分鏡卡能力 | 中（透過時間軸＋分段網格） | **最高** | 依展開目標（可選雙視圖切換） |
| 實作與狀態管理複雜度 | 中高 | 中 | 中高（僅多開案態切換） |

## 5. UI/UX 與動效設計規範

本節依據四大設計工程準則審查制定：`apple-design`、`emil-design-eng`、`find-animation-opportunities`、`animation-vocabulary`。

### 5.1 設計工程改造對照（`emil-design-eng`）

| Before | After | Why |
| --- | --- | --- |
| `StoryboardBoard` 內條件渲染直接切換顯示／隱藏且無過渡 | 偶發性面板（收合 AI 側欄、滑出檢查器、浮動 AI 指令列）以 `transform` + `opacity` 搭配 `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`、`220ms` 進出 | 避免介面瞬移造成空間迷失，同時維持 UI 動畫 `< 300ms` 的俐落感 |
| 按鈕僅有背景色 hover 變化，缺少按壓手感 | 可點按按鈕套用既有 `press-feedback`（`:active { transform: scale(0.97); }`，`transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1)`） | 依 Apple Design「在 pointer-down 回應」原則，給予立即實體回饋 |
| 時間碼與秒數使用比例字體造成跳動 | 所有時間碼（`00:00 / 00:43`）、幕數標記與秒數一律套用 `font-variant-numeric: tabular-nums` + monospace | 調整單幕秒數或播放進度時數字不左右抖動 |
| 若於高頻切換分鏡或模式加上淡入淡出動畫 | 點擊不同分鏡同步舞台與檢查器、鍵盤方向鍵切幕**維持 `0ms` 即時切換** | 每日操作上百次的高頻動作加動畫只會讓人覺得遲鈍 |
| 懸停效果未區分裝置指標型態 | 依 `src/index.css` 既有的 `@custom-variant hover`（`@media (hover: hover) and (pointer: fine)`）鎖定 hover 樣式 | 防止觸控裝置點擊後殘留黏滯 hover 狀態 |
| Popover／下拉選單從中心縮放或 `scale(0)` 進場 | 從觸發點展開（`transform-origin: var(--radix-popper-transform-origin)`），起點為 `scale(0.95)` + `opacity: 0` | 真實世界物體不會從零尺寸憑空出現，且需維持來源空間關聯 |

### 5.2 Apple Design 互動與材質細節（`apple-design`）

- **直接操作與 1:1 拖曳**：三軌時間軸的拖曳重排改以 Pointer Events（`setPointerCapture`）實作，拖曳時尊重抓取偏移（grab offset），放下時交給臨界阻尼彈簧（`damping: 1.0`、`duration: 0.28`，零過度回彈）歸位，並支援 `Alt + ← / →` 鍵盤無障礙重排。
- **可中斷性（Interruptibility）**：AI 側欄收合、抽屜滑出與浮動指令列皆使用可中斷的 CSS transition（或彈簧），中途再次點擊可從當前畫面位置平滑反轉，不鎖定使用者輸入。
- **空間一致性（Spatial Consistency）**：側欄從左收合就從左展開；方案 B 的檢查器抽屜從右滑入就向右退出；路徑嚴格對稱。
- **半透明 HUD 材質與無障礙降級**：Cinema Stage 內的鏡頭資訊膠囊與底部播控列採 `backdrop-filter: blur(12px)` 半透明深色材質，不搶畫面焦點；並提供 `@media (prefers-reduced-transparency: reduce)` 降級為高對比實色底、`@media (prefers-reduced-motion: reduce)` 將位移改為短淡入淡出（保留狀態辨識，不移除回饋）。

### 5.3 動效機會審查（`find-animation-opportunities`）

> 專案現況補充：前端使用 Tailwind CSS v4 與 `motion` v13.1.1（`src/index.css` 已有 `--ease-emphasized`、`--ease-exit`、`--motion-enter: 250ms`、`--motion-exit: 150ms`、`press-feedback`）。因 `motion` 在 14.2 前 shorthand `x`/`y` 跑在主執行緒，高負載場景（影片載入、波形重繪）優先使用 CSS transition 或明確 `transform` 字串以確保 GPU 合成。

#### Part 1 — Opportunities table

| # | Location | Today | Purpose | Frequency | Suggested motion |
| --- | --- | --- | --- | --- | --- |
| 1 | `VideoStudio` 可收合 AI 側欄與舞台底部浮動指令列（規劃新增，取代 `VideoWorkspace.jsx` 固定雙欄） | 左側 400px 永遠展開，無法收合釋放舞台 | Spatial consistency | Occasional | 側欄滑出／收合使用對稱路徑 `transform` + `opacity`、`220ms cubic-bezier(0.32, 0.72, 0, 1)`；浮動指令列以 `@starting-style` 從 `translateY(10px) scale(0.97); opacity: 0` 進場（`180ms cubic-bezier(0.23, 1, 0.32, 1)`），退出 `140ms`。`prefers-reduced-motion` 下改為 `opacity` 150ms 淡入淡出 |
| 2 | `MultiTrackTimeline` 分鏡拖曳排序（重構 `StoryboardTimeline.jsx`） | 以原生 HTML5 Drag-and-Drop 即時跳位，無位移過渡 | Feedback + Spatial consistency | Occasional | Pointer Events（`setPointerCapture`）1:1 跟隨，鄰近分鏡以 `transform: translateX(...)` 讓位（`180ms cubic-bezier(0.23, 1, 0.32, 1)`），釋放時臨界阻尼彈簧（`type: "spring", bounce: 0, duration: 0.28`）落位；`prefers-reduced-motion` 改為直接落位加邊框高亮 |
| 3 | `VideoStudio` 空專案 AI 啟動台 → 展開 Studio（若採方案 C） | `VideoWorkspace.jsx` 以 `showBoard` 條件渲染瞬間整頁跳轉 | Preventing a jarring change | Rare / first-time | 僅在開案首次展開執行一次輕量 `opacity: 0; transform: scale(0.985)` → settled（`240ms cubic-bezier(0.23, 1, 0.32, 1)`），不得阻擋點擊；`prefers-reduced-motion` 僅做 `opacity` 150ms crossfade |
| 4 | `StudioTopBar` / `StudioInspector` 主要操作與秒數微調按鈕 | 部分按鈕僅改背景色，無按壓縮放回饋 | Feedback | Tens/day | 套用既有 `press-feedback`（`:active { transform: scale(0.97) }`，`transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1)`），hover 狀態嚴格包在 `@media (hover: hover) and (pointer: fine)` |
| 5 | `CinemaStage` 首影格生成完成與成片就緒提示 | 圖片或影片載入後直接取代佔位符 | State indication | Rare / first-time | 新生成之首影格以 `opacity: 0; transform: scale(0.98)` → settled（`220ms cubic-bezier(0.23, 1, 0.32, 1)`）柔和浮現；`prefers-reduced-motion` 改為 `opacity` 150ms |

#### Part 2 — Rejected candidates

- **時間軸點擊切換分鏡（更新舞台與右側檢查器）**：**Rejected — 100+/day 高頻核心導覽。** 必須 `0ms` 即時切換，任何過場淡入淡出都會拖慢導演逐幕校對的節奏。
- **鍵盤快捷鍵操作（`← / →` 切幕、`Space` 預演、`Alt + ← / →` 移動幕次）**：**Rejected — 鍵盤觸發動作永不加動畫。** 必須零延遲反映。
- **配樂壓低曲線（`AudioTimeline` SVG envelope）進場繪製動畫**：**Rejected — 功能性數據呈現。** 使用者要快速讀取旁白與配樂音量壓低區間，線條繪製裝飾會干擾判讀。
- **時間軸每個分鏡塊逐一 Stagger 進場**：**Rejected — 高頻重繪與多幕編輯場景。** 每次 AI 修訂分鏡都會重繪時間軸，Stagger 會製造無意義的等待感。

#### Part 3 — Verdict

影片創作 Studio 屬於高頻率、資訊密集的專業創作工具，整體應採**極度克制的動效策略**：日常高頻選幕、鍵盤切幕與檢視數據全部維持零動畫，把動效預算集中在「AI 側欄收合與浮動指令列交接」及「時間軸拖曳排序的 1:1 實體感」這兩個最高槓桿互動上。實作時可直接針對上述表格項目逐一落地並於瀏覽器慢動作檢查。

### 5.4 本案採用的動畫詞彙對照（`animation-vocabulary`）

以下為設計與工程團隊溝通時統一採用的標準詞彙（引用自 `animation-vocabulary` 定義）：

- **Press / Tap feedback** — A subtle scale-down when an element is clicked, so it feels physical.（按鈕 `:active` 縮放至 `0.97`）
- **Drag to reorder** — Dragging items in a list to rearrange them, while the others shift to make room.（時間軸畫面軌拖曳換幕）
- **Spatial consistency** — Animating so an element keeps its identity and position across states, so users never lose track of where things went.（側欄／抽屜對稱路徑進出）
- **Origin-aware animation** — An element animates out of its trigger, like a popover growing from the button that opened it instead of from its own center which is the default in CSS.（模型選單、更多操作 Popover）
- **Crossfade** — One element fades out as another fades in, in the same spot.（`prefers-reduced-motion` 降級替代方案）
- **Tabular numbers** — Fixed-width digits so numbers don't shift around as they change. Essential for tickers, timers, and counters.（時間軸刻度、總片長與播控時間碼）
- **Frequency of use** — The more often a user sees an animation, the shorter and subtler it should be.（區分 100+/day 零動畫與偶發面板動畫的核心判準）
- **Reduced motion** — Respecting the user's prefers-reduced-motion setting by toning down or removing motion.

## 6. 建議的前端元件架構（無相容層重構）

依專案規範「不保留向後相容包裝、關注點分離」，實作時建議將 `src/components/video/` 重整如下，所有狀態寫入仍集中於 `useVideoStoryboard.js` 與 `storyboardActions.js`，不更動後端 API 契約：

### 6.1 保留並直接複用的現有模組

- `src/hooks/useVideoStoryboard.js`（已支援 `revise({ instruction, shotIds })`、首影格生成、腳本與文件匯入）
- `src/components/video/storyboard/storyboardActions.js`（桌機 Studio 與手機 `StoryboardSheet` 共用單一動作層）
- `src/components/video/storyboard/StoryboardSheet.jsx`（手機版 `<1024px` 保留，對齊視覺與狀態）
- `src/components/video/storyboard/CharacterList.jsx`、`ReferenceStrip.jsx`
- `src/components/video/SegmentGrid.jsx`、`SegmentedPlayer.jsx`、`SegmentEditDialog.jsx`（嵌入至統一 `CinemaStage` 的對應分頁模式）

### 6.2 新增／重構的 Studio 元件

| 元件 | 職責 | 取代對象 |
| --- | --- | --- |
| `studio/VideoStudioHeader.jsx` | 單行 Studio 頂部列：AI 側欄切換、專案標題／總幕數／總秒數／狀態膠囊、模型與拆段摘要、預覽送出／重擬／確認生成 CTA | 原 `StoryboardBoard.jsx` 頂部標題與底部送出列 |
| `studio/DirectorSidebar.jsx` | 可收合左側 AI 導演欄（對話流、分鏡摘要卡、上一版成片縮圖、帶 `@第N幕` 目標標籤與快捷建議的輸入框）；收合時交由舞台渲染 `FloatingDirectorBar` | 原 `VideoWorkspace.jsx` 內嵌左側欄 |
| `studio/CinemaStage.jsx` | 深色中性電影監看舞台，內建三模式切換（`分鏡預覽` / `分段網格` / `成片播放`）、16:9 畫幅即時預演（鏡頭 HUD、疊字、字幕、首影格）與底部播控列 | 原 `VideoWorkspace.jsx` 的 `showBoard` 互斥切換邏輯 |
| `studio/MultiTrackTimeline.jsx` | 同步三軌時間軸（畫面分鏡軌＋中文旁白軌＋配樂壓低曲線軌），支援 Pointer Events 拖曳排序、點選同步舞台與檢查器、新增分鏡 | 合併取代 `StoryboardTimeline.jsx` 與 `AudioTimeline.jsx` |
| `studio/StudioInspector.jsx` | 右側（或方案 B 滑出抽屜）四分頁檢查器：`本幕`、`全片`、`角色`、`聲音`，單頁聚焦當前任務 | 取代垂直表單堆疊的 `StoryboardBoard.jsx`、`ShotCard.jsx`、`GlobalCard.jsx`、`AudioCard.jsx` |
| `studio/VideoLaunchpad.jsx`（若採方案 C） | 空專案時的置中 AI 導演啟動台與近期影片清單 | 原 `VideoWorkspace.jsx` 空白對話態 |

- `src/InfographicGenerator.jsx`：影片創作分頁的桌機外層容器可視需要微調 padding，使 Studio 滿版比例更協調（不影響其他分頁）。

## 7. 建議分階段實作與驗證計畫

1. **階段一｜外殼與 AI 導演上下文聯動**
   - 抽出 `VideoStudioHeader`、`DirectorSidebar`（含收合與浮動指令列）與 `selectedShotId` 單一狀態源。
   - 串接 `@第N幕` 鎖定標籤至既有 `revise({ instruction, shotIds })` 與情境快捷指令。
2. **階段二｜深色 Cinema Stage 與分頁檢查器**
   - 實作 `CinemaStage`（分鏡預覽即時綁定＋無縫切換 `SegmentGrid` / `SegmentedPlayer`）。
   - 實作 `StudioInspector`（本幕／全片／角色／聲音四分頁），移除舊表單長卷軸結構。
3. **階段三｜三軌同步時間軸與鍵盤操作**
   - 整合畫面、旁白字幕與配樂壓低曲線為 `MultiTrackTimeline`，補上 Pointer Events 拖曳排序與零動畫鍵盤快捷鍵。
4. **階段四｜手機版對齊與完整驗證**
   - 檢核手機版 `StoryboardSheet` 與 `storyboardActions.js` 完整相容並對齊語意色票。
   - 更新並新增 Vitest 元件測試（每個測試檔維持 `afterEach(cleanup)`），執行 `corepack pnpm lint`、`corepack pnpm exec vitest run`、`corepack pnpm build`。
   - 依 `verify-pixora` 流程在真實瀏覽器（桌機 1440px、筆電 1280px、手機 390px，含 Light / Dark 與 `prefers-reduced-motion`）實機截圖驗收。

## 8. 進入實作前待拍板項目

- [ ] **主要版面方案**：選擇 **方案 A（經典三欄 Studio）**、**方案 B（視覺分鏡板）**，或 **方案 C（AI 啟動台 → 展開方案 A／B）**。
- [ ] **雙視圖切換需求**：若採方案 A，是否要在 Cinema Stage 頂部多保留一個「分鏡總覽（16:9 卡片網格）」切換鍵，兼得方案 B 的總覽優勢？
- [ ] **1280px 視窗預設策略**：桌機較窄視窗（`1024px–1360px`）進入 Studio 時，左側 AI 導演欄是否預設自動收合為舞台底部浮動指令列，以優先保留舞台與檢查器寬度？
