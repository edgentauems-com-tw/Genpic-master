# 分鏡 agent 與影片設計系統計畫

> 文件狀態：第 1、2 階段已實作；第 3 階段核心（`/last-frame`、長片拆段、`/render` 串接、腳本文件匯入、分段重試／單段修改與沿用、創作紀錄自動儲存）及來源文件（DOCX／PDF／MD／TXT）擬分鏡已上線；剩餘收尾、階段 3.5 基礎優化與階段 4–7 見第 9 節
> 建立日期：2026-11-24；更新日期：2026-11-27
> 範圍：影片創作（`src/components/video/`、`api/video-jobs`、`api/_shared/videoModelFamilies.js`）新增分鏡 agent、結構化分鏡、依腳本整理與腳本文件匯入、角色參考、長片拆段與後製組合（旁白、字幕、品牌套件、文件轉影片），以支援企業教育訓練、SOP 解說、品牌風格與產品介紹影片
> 前置文件：[VIDEO_GENERATION_PLAN.md](./VIDEO_GENERATION_PLAN.md)（影片生成本身的架構、狀態機與模型實測）

## 1. 背景與依據

### 1.1 問題

使用者寫影片描述時，會把每一幕依序寫出來。整段描述直接放進對話，串流很快就變得很長，也不容易針對其中一幕修改。目前的「AI 優化」（`api/video-prompt`）只把一段文字改寫成另一段文字，沒有分鏡的概念，也看不出改了哪裡。

另一類使用者（例如 SOP 製作者）會先在 Word 寫好完整的分鏡稿：每個場景有標題、一大段逐字推敲過的提示詞和參考圖。這類稿件不需要 agent 重新規劃，反而要求原文照用；但單段常超過模型的提示詞上限，參考圖也多半是多格拼圖或附中文標註的說明圖，不能直接當首影格。
### 1.2 Kling 文章的重點

參考資料見第 11 節。

1. **提示詞七要素**：主體、動作與運動、環境、運鏡、光線、風格與節奏、限制條件。寫之前先問七個問題：誰或什麼、發生什麼事、在哪裡、怎麼拍、光線如何、風格與節奏、哪些東西要保持一致。
2. **兩種多鏡頭**：
   - Multi-Shot：由模型自己規劃鏡頭。
   - Custom Multi-Shot：使用者逐鏡指定秒數、景別、角度、運鏡。
3. **全片設定加上時間碼**：先寫全片共用的風格、角色與限制，再寫 `00:00–00:03` 這類分時段描述，鏡頭之間比較一致。
4. **常見錯誤**：
   - 描述太模糊。
   - 只描述靜止畫面。
   - 短片塞太多事件。
   - 沒寫哪些東西要保持一致。
   - 運鏡指令互相衝突，例如固定鏡頭又要快速推近。
   - 動作量和片長不相稱。
5. **時間軸組合**：長片拆成多段生成，最後在時間軸上組合。Pixora 目前只能使用 Foundry 上的 `Fal-Kling-V3-Pro` 與 `Fal-MiniMax-H3-Max`，單次生成最長都是 15 秒，所以超過 15 秒的影片一定要拆段（見第 6 節）。

文章也提醒：**分鏡表上的秒數不保證剛好在那一秒切換。**

### 1.3 已查證的模型能力（fal API 文件，2026-11-24）

| 能力 | Kling V3 Pro（`kling-v3-pro`） | MiniMax H3 Max（`minimax-h3-max`） |
|---|---|---|
| 多鏡頭 | `multi_prompt: [{ prompt, duration }]`，每幕 1–15 秒；文生影片和圖生影片都支援；與 `prompt` 二選一 | 不支援，只有單一 `prompt` |
| 鏡頭規劃 | `shot_type`：`customize`（預設）或 `intelligent` | — |
| 角色參考 | `elements`：正面圖加 1–3 張參考圖，或一段影片；在提示詞裡寫 `@Element1` 引用；可綁定 `voice_id` | — |
| 負面提示 | `negative_prompt`，最多 2,500 字元 | — |
| 提示詞長度 | `prompt` 最多 2,500 字元；`multi_prompt[].prompt` 的 schema 沒有標示上限 | 未標示，第 0 階段確認 |
| 原生音訊 | `generate_audio`：中文、英文語音，其他語言會自動翻成英文 | 固定有音訊，也可指定 `target_audio_url` |
| 單次長度 | 字串列舉 `"3"`–`"15"`，只能整數秒 | 約 1–15 秒 |
| 生成速度（5 秒） | 約 160–310 秒 | 約 20–30 秒 |
| 模型自行生成繁中字 | 字形錯誤 | 短而明確的字正確，背景招牌仍是亂碼 |

所以 Kling 可以原生接收結構化分鏡，MiniMax 則必須合併成一段文字。速度與繁中字的實測見 [VIDEO_GENERATION_PLAN.md](./VIDEO_GENERATION_PLAN.md) 第 8 節。

### 1.4 平台限制與企業影片需求

- 目前不能使用 Kling 4.0，只能使用 Kling V3 Pro 與 MiniMax H3 Max，**單次最長 15 秒**。
- 企業的四種主要需求：

  | 需求 | 典型長度 | 關鍵要求 |
  |---|---|---|
  | 教育訓練 | 2–10 分鐘 | 中文旁白、字幕、章節標題 |
  | SOP 解說 | 1–5 分鐘 | 步驟正確、畫面文字精準、可放實際操作畫面 |
  | 品牌風格 | 15–60 秒 | 品牌風格一致、logo 片頭片尾、配樂 |
  | 產品介紹 | 30–90 秒 | 產品外觀不變形、規格標註、行動呼籲片尾 |

- 這四種需求幾乎都超過 15 秒，也都需要正確的畫面文字。因此長片拆段與所有畫面文字都由 Pixora 後製組合，不交給影片模型。只有需要真實動態的幕才用模型生成。

## 2. 使用流程

```
概述 ─┬─ 直接生成 ───────────────────────────────► 單幕分鏡 ─► 生成
      └─ 生成分鏡 ─► agent 擬稿 ─► 使用者確認／修改 ─► 多幕分鏡 ─► 生成
腳本 ─┬─ 貼上逐場景文字 ─┐
      └─ 匯入腳本文件 ───┴─ 依腳本整理 ─► 使用者確認／修改 ─► 腳本分鏡 ─► 生成
```

- 輸入區有兩個主要按鈕：
  - **直接生成**：維持現在的速度感。開啟 AI 優化時，agent 會產生只有一幕的分鏡，不追問問題。
  - **生成分鏡**：agent 依照概述和片長擬出分鏡草稿，右側畫布打開分鏡板。
- **依腳本整理**：給已經寫好逐場景提示詞的使用者，細節見 4.4。
  - 「生成分鏡」旁的選單提供「依腳本整理」；輸入區的附件選單提供「匯入腳本文件」。
  - 一個場景對應一幕。agent 不重新規劃、不改寫原文，只補標題與秒數；原文超過模型上限時才濃縮，並標示「AI 濃縮」。
  - 對話串流同樣只放摘要卡，原文只在分鏡板顯示。
- **確認階段**：
  - 使用者可以直接編輯欄位，也可以在對話中下指令，例如「第 3 幕改成夜景」或「整體節奏快一點」。
  - agent 只修改受影響的幕，在分鏡板上標出「AI 已修改」。
- **對話串流**：只放固定高度的摘要卡，內容包括首影格、標題、幾幕幾秒、分鏡圓標。完整內容一律在分鏡板查看，對話不會隨幕數變長。
- **生成後**：可以從影片卡重新打開那次的分鏡，改完再生成。分鏡會存進任務，見第 7 節。

## 3. 分鏡資料格式

前端、agent、後端驗證和資料庫都使用同一份格式。「直接生成」就是 `shots` 只有一項。

```jsonc
{
  "title": "晨光咖啡廳",                       // 摘要卡標題，最多 30 字
  "global": {
    "style": "溫暖寫實，電影感，淺景深",
    "lighting": "清晨側光，暖色調",
    "constraints": ["咖啡師的圍裙與髮型全片一致", "不出現文字與 logo"],
    "negative": "blur, distort, low quality",  // 只有 Kling 使用
    "brandKitId": "…",                         // 第 5 階段：logo、片頭片尾、配樂
    "subtitles": true,                         // 第 4 階段：把旁白燒成字幕
    "characters": [                            // 第 2 階段
      // 最多 3 個；name 最多 30 字且不重複；uploadIds 2–4 張，第一張為正面圖；
      // imageLabel 把腳本中的 @ImageN 綁到這個角色（null 代表不對應）
      { "id": "c1", "name": "咖啡師", "description": "30 歲女性，短髮，深綠圍裙", "uploadIds": ["…"], "imageLabel": null }
    ]
  },
  "shots": [
    {
      "id": "s1",
      "title": "開店",              // 選填：場景標題，顯示在分鏡卡、時間軸與摘要卡；依腳本整理時必填
      "script": null,              // 依腳本整理：送給模型的原文；有值時取代 shotSize 到 environment 五個欄位，見 4.4
      "scriptOriginal": null,      // agent 濃縮過 script 時保留使用者原文，可還原
      "references": [],            // 第 3 階段：腳本文件的參考圖 [{ "label": "Image1", "uploadId": "…" }]，只供檢視與挑選，不直接送給模型
      "startFrameUploadId": null,  // 第 3 階段：段落第一幕的首影格
      "source": "generate",        // generate（預設）| image（第 4 階段開放）| video（第 5 階段開放）
      "uploadId": null,            // source 為 image 或 video 時的素材
      "cut": false,                // 第 3 階段：true 代表場景轉換，不接續前一幕的最後一格
      "duration": 3,
      "shotSize": "wide",          // extreme-wide | wide | medium | close-up | extreme-close-up
      "angle": "eye-level",        // eye-level | high | low | overhead | dutch
      "camera": "slow-push-in",    // static | slow-push-in | pull-out | pan-left | pan-right | tilt-up | tilt-down | orbit | tracking | handheld
      "action": "咖啡師推開店門，陽光灑進空蕩的店內",
      "environment": "木質吧台、窗邊盆栽",
      "characterIds": ["c1"],      // 第 2 階段
      "narration": "每天開店前，先確認咖啡機的水壓。",  // 第 4 階段：旁白，也是字幕來源
      "onScreenText": ["步驟 1：檢查水壓"],          // 第 4 階段：由組合服務疊加，不交給模型畫
      "dialogue": [                // 第 7 階段
        { "characterId": "c1", "line": "早安，今天也一起加油。", "language": "zh", "tone": "溫柔", "pace": "slow" }
      ],
      "sound": "門鈴聲、遠處車聲"   // 第 7 階段
    }
  ]
}
```

- 景別、角度、運鏡使用固定列舉值。UI 用下拉選單選，驗證規則也才有辦法判斷運鏡是否衝突。不提供自由輸入。
- 每一幕只能是兩種寫法之一：
  - **結構化幕**：`script` 為 `null`，由 `shotSize`、`angle`、`camera`、`action`、`environment` 組成提示詞。
  - **腳本幕**：`script` 有值，上述五個欄位必須為 `null`。`duration`、`cut`、`characterIds` 等其他欄位照常使用。
  - 同一份分鏡可以混用。例如腳本匯入後，使用者自己新增一幕結構化幕。
- 動作與環境的文字原本是中文就保留中文，轉成模型參數時再組成提示詞。
- 限制：

  | 項目 | Kling | MiniMax |
  |---|---|---|
  | 單一任務的秒數加總 | 等於任務的 `duration_seconds`，3–15 整數秒 | 1–15 秒 |
  | 每幕秒數 | 1–15 秒 | 1–15 秒 |
  | 幕數上限 | 先暫定 6 幕，等實測後再修正（見第 10 節） | 6 幕 |
  | 轉換後的提示詞長度 | 單幕 `prompt` ≤ 2,500 字元；`multi_prompt` 每幕上限第 0 階段確認；`negative_prompt` ≤ 2,500 字元 | 合併後全文的上限第 0 階段確認 |
  | 整支影片 | 第 1、2 階段最長 15 秒；第 3 階段起由第 6 節的規則拆段 | 同左 |

## 4. 分鏡 agent

### 4.1 端點

新增 `POST /api/video-storyboard`，取代並移除 `api/video-prompt`。draft、revise、fromScript 回 202 與 `jobId`，由 `video_storyboard_jobs` worker 執行（避開 SWA 45 秒上限），前端輪詢 `GET /api/video-storyboard/jobs/{id}`；inspect 同步回 200。

| 動作 | 輸入 | 輸出 |
|---|---|---|
| `draft` | `brief`（有 `uploadId` 時為選填補充說明）、`uploadId?`（來源文件：DOCX、PDF、TXT、MD；第 6 階段擴充 PPTX）、`modelKey`、`durationSeconds`、`hasStartFrame`、`shotCount?`（直接生成時指定）、`characters?`、`history?`（先前對話） | `{ storyboard, explanation, referencePreviews? }`，見 6.7；需要先追問時為 `{ question, request }` |
| `revise` | `storyboard`、`instruction`、`shotIds?`（限定修改的幕 ID 清單）、`history?`（先前對話） | `{ storyboard, changedShotIds, explanation }`；需要先追問時為 `{ question, request }` |
| `fromScript` | `script`（貼上的文字）或 `uploadId`（DOCX、TXT、MD 腳本文件）、`modelKey`、`characters?` | `{ storyboard, explanation, shotNotes, referencePreviews }`，見 4.4 |

- 沿用 `requireAuth`、`rateLimit`、`resolveIdentity`。
- 模型經 `resolveRoleModel(tenantId, "video_storyboard")` 取得，呼叫 `llmRuntime.generateJson()`。
- `question`：缺少只有使用者知道、且會嚴重影響結果的資訊時，agent 先問一題、不產生分鏡；前端把回答併入 `request` 後重新送出。其他情況自行假設，並在 `explanation` 寫明假設了什麼。直接生成、`fromScript` 與限定 `shotIds` 的修改不追問。
- 有首影格時，agent 只描述動作、運鏡和時間上的變化，不重新描述圖片裡已有的內容。這是 Kling 對圖生影片的建議。

### 4.2 系統提示詞要點

1. 依片長分配事件，**每幕只放一個主要動作**。
2. 每幕都要涵蓋七要素，缺的由全片設定補上。
3. 使用者用引號標示的文字必須原樣保留。延續現有 `video-prompt` 的檢查。
4. 不自行讓模型畫出文字、招牌或 logo。需要的畫面文字一律放進 `onScreenText`，由組合服務疊加（第 6 節）。
5. 修改時只能改指令指到的幕，其他幕必須逐字相同，並回傳 `changedShotIds`。
6. 腳本幕的 `script` 不改寫。`revise` 指到腳本幕時，只依指令修改 `script` 中被點名的句子，其餘逐字保留。

### 4.3 後端驗證（`api/_shared/videoStoryboard.js`）

**硬性錯誤：直接回 HTTP 400 或 502，不自動修正**

- 不符合 schema。
- 列舉值不合法。
- 秒數加總不等於總長。
- 單幕秒數超出模型範圍。
- 幕數超過上限。
- 引號內的文字沒有保留。
- 同一幕同時有 `script` 與結構化欄位，或兩者皆無。
- 轉換後的提示詞超過第 3 節的長度上限。以第 5 節實際組出的文字計算，不只計算 `script`。

**提醒：回傳 `warnings[]`，UI 顯示在對應分鏡卡上，不阻擋生成**

| 規則 | 判斷方式 |
|---|---|
| 動作過多 | 單幕秒數 ≤ 2，但 `action` 有超過一個動詞片語（以「，」「然後」「接著」切分） |
| 運鏡衝突 | 只檢查列舉值的固定組合，例如 `camera=static` 時 `action` 卻寫了「推近」「拉遠」 |
| 缺少一致性限制 | 有 2 幕以上出現同一個角色，`global.constraints` 卻是空的 |
| 只有靜止畫面 | `action` 沒有任何動作詞 |
| 模型看不到引用的圖 | 腳本幕的 `script` 含 `@Image1`、`@參考圖片` 這類 `@` 引用，但沒有對應的首影格或角色參考（第 2 階段起，指定為角色或物件參考的圖會轉成 `@ElementN`，見第 5 節） |

前四條只檢查結構化幕。腳本幕的動作量由 agent 判斷，寫在 `shotNotes`（見 4.4）。

### 4.4 依腳本整理與腳本文件匯入

**目的**：使用者已經寫好逐場景提示詞時，一個場景對應一幕，原文照用；agent 只負責切場景、補缺漏，以及處理超過模型上限的部分。

**輸入**

- **貼上文字**（第 1 階段）：`fromScript` 的 `script`，最多 50,000 字。agent 依「場景 1」「第 1 幕」「Scene 1」、編號標題、時間碼段落或空行切分場景。
- **腳本文件**（第 3 階段）：先以 `purpose: "document"` 上傳，再以 `uploadId` 呼叫 `fromScript`。
  - `.txt`、`.md`：`parseScriptText` 以 `#`～`######` 標題行切場景，第一個標題之前是全片設定，每場原文照用；沒有 `#` 標題回 HTTP 422，不交給 agent 猜測切分。
  - `.docx`：新增 `api/_shared/scriptDocument.js`，直接讀取 OOXML。AnyDoc 只輸出文字，會丟掉內嵌圖片，所以不使用 `documentParser.js`。解析方式如下：
    - 用 `jszip` 開檔、`fast-xml-parser`（`preserveOrder`）讀 XML，兩者都是 `api` 的直接相依套件。解壓總量上限 200MB。
    - 依 `word/document.xml` 的段落順序切場景。場景標題是 Heading 樣式的段落，或整段粗體且不超過 30 字的段落。
    - 標題之後、下一個標題之前的文字是該場景的原文；其中的內嵌圖片（`r:embed` 對應 `word/media/*`）依出現順序成為該場景的 `references`，標籤在整份文件內連號：`Image1`、`Image2`…。第一個標題之前的圖片不匯入，並列在 `explanation`。
    - 上限：每場景 10 張、整份 40 張圖片，場景數不超過 `MAX_SHOTS`，原文 50,000 字；超過回 HTTP 422。
    - 同一張圖重複出現時共用同一個上傳。
    - agent 成功且通過幕數與原文檢查後，才以 `sharp` 重新編碼（長邊 2048、JPEG）並存成使用者擁有的 `image` 上傳；同時回傳 160px 縮圖 `referencePreviews`，供分鏡卡顯示。
    - 不支援的圖片格式（EMF、WMF）與外部連結圖片不匯入，並列在 `explanation`。
    - 找不到任何場景標題時回 HTTP 422，訊息說明可辨識的標題格式。不退回整份文字交給 agent 自行猜測。
  - PDF、PPTX 這類「依內容生成影片」的文件走 6.7 的 `draft`（帶 `uploadId`），不走腳本匯入。
  - **腳本範本與說明**：「生成分鏡」下拉選單的對話框提供撰寫指南、匯入限制、通用 AI 提示詞（ChatGPT、Copilot、Gemini 皆可，輸出 `##` 分場的 Markdown），以及 `public/templates/` 的 DOCX 範本與清潔七步驟範例。內容的單一來源是 `src/lib/videoScriptTemplate.js`；DOCX 以 `pnpm templates:video` 重新產生，測試會用 `parseScriptDocx` 實際解析兩份檔案。

**agent 的工作**

- 貼上文字由 agent 切場景；DOCX 由解析器切好後，連同場景交給 agent。agent 必須回傳相同的幕數與順序。
- 每幕產生：
  - `title`：沿用原標題，沒有標題時才補。
  - `duration`：依原文中的「5 秒」「5-second」等描述，沒寫就用模型預設值。
  - `cut`：場景之間預設 `true`；原文明寫延續上一幕時設為 `false`。
  - 原生音訊：原文要求「無配樂、無聲音」時，在 `explanation` 提醒使用者關閉原生音訊。
- 原文不改寫。轉換後的提示詞超過第 3 節的上限時才濃縮該幕，規則如下：
  - 優先把多幕重複的一致性描述移到 `global.constraints`，禁止清單移到 `global.negative`。
  - 仍超過上限時才刪減該幕的修飾語。引號內的文字與 `@` 引用必須保留。
  - 濃縮後的文字寫入 `script`，原文寫入 `scriptOriginal`，UI 標示「AI 濃縮」。
- `shotNotes`：每幕最多 3 則建議，顯示在分鏡卡上，不阻擋生成。例如：
  - 「5 秒內有 12 個動作，建議拆成 3 幕」。
  - 「原文要求畫出『工作進行中』字樣，模型會寫錯字，建議改用首影格或 `onScreenText`」。
  - 「參考圖是多格拼圖，不適合直接當首影格」。

**後端驗證**（在 4.3 之外另加）

- 貼上文字：每個沒有濃縮的 `script`，在正規化空白後，必須是原文的連續片段，且依序、不重疊出現；否則回 502，不靜默套用。
- DOCX：幕數與順序必須等於解析器切出的場景；沒有濃縮的幕，`script` 必須等於該場景原文。
- 濃縮過的幕：`scriptOriginal` 必須符合上述規則，且濃縮後的 `script` 必須在長度上限內。
- 第 1 階段整支影片最長 15 秒。腳本加總超過時回 HTTP 400，並說明要等第 3 階段的長片拆段，或先刪減場景。

**參考圖與首影格**（第 3 階段）

- 分鏡卡顯示 `references` 縮圖。使用者可以：
  - **設為首影格**（已實作）：寫入 `startFrameUploadId`。只有第 1 幕或 `cut: true` 的幕可以設定（見 6.3）；工作區已附加首影格時，第 1 幕不能再設定。該段改用 i2v，建立專案時檢查上傳仍屬於使用者且未過期（48 小時）。目前不檢查圖片比例。取消場景轉換時自動清除。
  - **產生乾淨首影格**：以這張圖和該幕內容產生 16:9 畫面，完成後設為該幕的首影格。適合多格拼圖或附中文標註的說明圖；等待期間若該幕已變更，不覆蓋使用者的新設定。
  - **設為角色或物件參考**：從分鏡卡的參考圖建立角色或加入既有角色，並套用到該幕。若角色只有一張圖，先到全片設定補足另一個角度，再送出生成。
- 沒有被選用的參考圖不會送給模型。

## 5. 轉成模型參數

`api/_shared/videoStoryboard.js` 的 `compileStoryboard(familyId, storyboard)` 依模型家族轉換分鏡，`buildVideoRequest` 改成接收 `storyboard`。轉換全部由程式固定處理，不經過 LLM，同一份分鏡每次都會得到相同的請求。

- **Kling**：
  - `shots.length === 1`：使用 `prompt`。
  - 否則使用 `multi_prompt`，並送出 `shot_type: "customize"`。
  - 每一幕的提示詞：`[global.style]. [global.lighting]. [shotSize], [angle], [camera]. [action]. [environment]. Keep: [constraints]`。
  - 腳本幕的提示詞：`[script]` 加上 ` Keep: [constraints]`（有 constraints 時），不附加風格與光線，避免和原文衝突。第 2 階段起，`@ImageN` 會換成指定的 `@ElementN`。
  - `negative_prompt` 使用 `global.negative`。
- **MiniMax**：合併成一段帶時間碼的提示詞：

  ```
  Overall style: … Lighting: … Consistency: …
  [00:00–00:03] Wide shot, eye level, slow push-in. …
  [00:03–00:06] Close-up, …
  ```

  腳本幕在時間碼後直接放 `script`。

  MiniMax 沒有角色參考功能。分鏡有 `global.characters` 時不會送出參考圖，角色改寫成 `名稱（description）` 放進每一幕；送出列要明確標示「MiniMax 不使用角色參考圖」，不能看起來像有送出參考圖。

- 實際送出的文字寫進任務的 `prompt` 欄位，方便查問題；Kling 的多幕請求以 JSON 字串存放。

## 6. 長片與後製組合

### 6.1 原則

- 模型只負責「需要真實動態的畫面」。拆段、接續、旁白、字幕、畫面文字、logo、片頭片尾、配樂都由 Pixora 組合。
- 組合規則全部由程式固定處理，不經過 LLM；同一份分鏡每次都會得到相同的組合結果。

### 6.2 四種需求的組合方式

| 需求 | 主要畫面來源 | 模型生成的比例 | 聲音與文字 |
|---|---|---|---|
| 教育訓練 | Pixora 生圖或簡報頁（`image`） | 低，只用在情境示範 | 旁白＋字幕＋章節標題 |
| SOP 解說 | 螢幕錄影或實拍（`video`）、步驟圖（`image`） | 低，精確操作不交給模型 | 旁白＋字幕＋步驟標題 |
| 品牌風格 | 模型生成（`generate`） | 高 | 配樂、logo 片頭片尾，可選旁白 |
| 產品介紹 | 以產品圖當首影格或角色參考的生成幕 | 中到高 | 規格標註、行動呼籲片尾、旁白 |

### 6.3 拆段與接續

- 程式依序把連續的 `generate` 幕分組成「段」。每段就是一個 `video_generation_jobs` 任務，沿用現有狀態機與重試。
- 分組規則：
  - 每段秒數加總不超過 15 秒；Kling 每段至少 3 秒，且為整數秒。
  - 遇到 `image`、`video` 幕或 `cut: true` 時斷段。
  - 單幕超過 15 秒，或分組後某段不符合秒數限制時，視為硬性錯誤，請使用者或 agent 調整秒數。
- 接續：
  - 同一場景跨段時，前一段完成後擷取最後一格，作為下一段的首影格（Kling 用 `start_image_url`，MiniMax 用 `image_url`）。所以**同一場景的段落必須依序生成**。
  - `cut: true` 之後的段沒有接續關係，可以平行送出，但仍受送出速率限制。這類段落的第一幕可用 `startFrameUploadId` 指定首影格（見 4.4）。
  - agent 擬稿時應在場景轉換處設定 `cut: true`，減少需要依序生成的段落。
- 長片的完整分鏡存在 `video_projects.storyboard`；每段任務的 `storyboard` 只存該段的幕。

### 6.4 旁白與字幕

- 旁白用 Azure AI Speech 的台灣中文神經語音逐幕合成。語音名稱在第 0 階段確認。
- 有旁白的幕，秒數至少要等於旁白長度加 0.5 秒。`generate` 幕取整數秒後，重新套用 6.3 的分組規則。
- 字幕依標點把旁白切句，時間取自語音合成的句子或字詞邊界事件。字幕以 ASS 格式燒進畫面，字型隨組合服務打包 Noto Sans TC（OFL 授權），並另外輸出 `.srt`。
- `onScreenText` 以固定版型疊加，例如步驟標題、規格標註。
- 有旁白時，Kling 送 `generate_audio: false`，避免人聲重疊。MiniMax 一律有音軌，組合時把該段音軌靜音或壓成背景音量。

### 6.5 品牌套件

- 新增租戶層級的 `brand_kits` 資料表，包含：
  - logo（透明背景 PNG）、主色。
  - 字型：限組合服務內建的字型清單。
  - 片頭與片尾樣板：logo、標語、行動呼籲文字。
  - 浮水印位置。
  - 背景音樂：只接受管理員上傳、具授權的音檔。
- 分鏡以 `global.brandKitId` 套用品牌套件。`global.style` 可以從既有風格庫（`styles`）帶入。

### 6.6 組合服務（`services/video-render-service`）

- 比照 `services/ppt-master-service`：獨立容器，API 透過 `VIDEO_RENDER_SERVICE_URL`、`VIDEO_RENDER_SERVICE_KEY` 呼叫。App Service 本身不安裝 ffmpeg。
- 已上線：Container App `ca-video-render`（`cae-genpic` 環境，ingress 只允許 App Service 對外 IP），API client 為 `api/_shared/videoRenderClient.js`，部署流程為 `.github/workflows/video-render-service.yml`。
- 端點：
  - `POST /last-frame`：擷取影片的最後一格，供下一段當首影格。
  - `POST /render`：依組合描述輸出 MP4 與 SRT。已上線的第一版只做串接：依序接合各段，規格一致時直接複製串流，不一致時重新編碼成第一段的尺寸與影格率；最多 40 段。由 `video_renders`（migration `038`）與 `api/_shared/videoRenders.js` 的 worker 呼叫，以 `lock_version` 防止過期 worker 覆寫，狀態機見 `api/_shared/__tests__/VideoRender.tla`。
- 輸入與輸出都使用 Blob SAS URL，檔案不經過 API。
- 組合描述由 API 依確認後的分鏡產生，內容包括：
  - 時間軸上的片段，以及轉場（只提供直接切換和 0.5 秒交叉淡化）。
  - ASS 字幕、`onScreenText`、旁白音軌。
  - 背景音樂；有旁白時自動壓低音量。
  - logo 浮水印、片頭與片尾。
- 輸出 1080p H.264＋AAC 的 MP4，以及 `.srt`。SCORM 等 LMS 封裝不在本計畫範圍。
- 新增兩張資料表：
  - `video_projects`：完整分鏡、品牌套件、段落順序、狀態。
  - `video_renders`：組合任務，狀態為 `queued`→`processing`→`succeeded` 或 `failed`。worker 比照影片任務，並用 TLA+ 驗證「只送出一次、舊 worker 不能覆蓋結果」。

### 6.7 文件轉影片

- 統一整合在 `draft` 動作帶入 `uploadId`（不再另立 `fromDocument` 動作，見 4.1）：
  - **已上線前半**：`api/_shared/sourceDocument.js` 解析 DOCX、PDF、TXT、MD 並擷取內嵌圖片標記 `[ImageN]`；`brief` 轉為補充說明（對象、語氣、重點），agent 依文件步驟擬出結構化分鏡並挑選對應的 `references`（目前全數產出 `generate` 幕）。
  - **第 6 階段待補後半**：
    - 擴充解析 PPTX，簡報有 `speaker_notes` 時直接帶入 `narration`。
    - 配合第 4 階段開放的靜態圖幕，每個步驟預設產出低成本 `source: "image"`（使用文件參考圖、簡報頁或 Pixora 生圖），只把需要動態示範的步驟標成 `generate`，並在 `explanation` 說明理由；使用者可逐幕切換來源。
- 精確的軟體操作步驟，第 5 階段起 UI 建議上傳螢幕錄影（`source: "video"`），不要用模型生成。
- 與 4.4 的差別：
  - `draft`（帶 `uploadId`）把一般文件（手冊、文章、簡報）轉成影片，由 agent 規劃畫面。
  - `fromScript` 匯入使用者已經寫好的分鏡稿，原文照用。

### 6.8 生成時間與成本監視

- Kling 生成 5 秒就要 160–310 秒，同一場景的段落又必須依序生成，一支長片的生成時間可能超過 30 分鐘。工作壽命與 UI 進度要以「專案」為單位顯示。
- 分鏡板底部只顯示預估時間與段數，**前台不顯示任何金額**。
- 用量額度：
  - 一般使用者沿用每人每日影片任務額度；只計入新生成的分段，排隊時取消、生成失敗或沿用既有結果的分段不計入。
  - 後台使用者列表在「影片創作」開關旁新增「不限額」開關（`users.video_unlimited`）。開啟後不檢查每日額度，給真正需要大量製作或開發測試的人使用。
  - 不限額只取消每日額度，使用者仍須開放影片創作；租戶的每分鐘送出上限（`submits_per_minute`）照常套用，因為它保護的是 Foundry 的速率限制。
  - `/api/me` 回傳 `videoUnlimited`，前台額度顯示改為「不限額」。
  - `createVideoJob` 改從使用者資料讀取這個開關，並移除目前沒有呼叫端使用的 `bypassQuota` 參數。
- 成本只在後台管理監視：
  - 依任務記錄的 `model_key`、`mode`、`duration_seconds`、`generate_audio`，以及第 2 階段起是否使用 `elements`，統計已成功生成的秒數。
  - 可依使用者、模型、台灣日期區間篩選，並標示不限額的使用者；沿用影片不重複計入生成秒數。
  - 組合服務的輸出分鐘數另外列出；旁白合成字數待第 4 階段有實際資料才顯示數字。
  - 管理員可在影片模型目錄設定每秒美元單價。報表用**目前單價**乘以成功生成的秒數，不代表供應商帳單；未定價秒數另列，零元也能明確設定。

## 7. 資料庫（`036_video_storyboard.sql`）

```sql
ALTER TABLE video_generation_jobs
  ADD COLUMN storyboard jsonb NOT NULL,
  DROP COLUMN original_prompt;

ALTER TABLE users
  ADD COLUMN video_unlimited boolean NOT NULL DEFAULT false;
```

- `storyboard` 是使用者確認過的分鏡，也是「重新打開分鏡」的資料來源。
- `video_unlimited` 是 6.8 的不限額開關，預設關閉。
- 現有影片任務沒有分鏡。依 repo 規範不做資料轉換；這支 migration 會刪除預覽階段的影片任務與對應的影片歷史紀錄。
- CI/CD 不會執行 migration，部署前要手動執行：

  ```powershell
  node api/scripts/migrate.cjs 036_video_storyboard.sql
  ```

## 8. 前端

### 8.1 檔案

| 檔案 | 責任 |
|---|---|
| `src/components/video/storyboard/StoryboardBoard.jsx` | 分鏡板：全片設定卡、分鏡卡列表、時間軸、底部「確認並生成」 |
| `src/components/video/storyboard/ShotCard.jsx` | 單幕編輯：景別、角度、運鏡下拉選單，秒數加減按鈕，動作文字框，提醒，單幕重寫與刪除。腳本幕改顯示標題、可收合的原文編輯區（預設收合，顯示字數與上限）、「AI 濃縮」標籤與「還原原文」、`shotNotes`，第 3 階段加入參考圖縮圖列 |
| `src/components/video/storyboard/GlobalCard.jsx` | 風格、光線、限制條件；第 2 階段加入角色列 |
| `src/components/video/storyboard/StoryboardTimeline.jsx` | 依秒數比例分段、可拖曳排序；第 3 階段起顯示段落界線、各段生成狀態與預估時間 |
| `src/components/video/StoryboardSummaryCard.jsx` | 對話串流中的固定高度摘要卡 |
| `src/components/video/VideoWorkspace.jsx` | 輸入區：「生成分鏡」旁的「依腳本整理」選單項目；第 3 階段在附件選單加入「匯入腳本文件」（DOCX、TXT、MD） |
| `src/hooks/useVideoStoryboard.js` | 擬稿、修改與依腳本整理的請求、本機編輯狀態、`changedShotIds` 標記 |
| `src/services/aiService.js` | 新增 `draftVideoStoryboard`、`reviseVideoStoryboard`、`scriptToVideoStoryboard`，移除 `optimizeVideoPrompt` |
| `src/hooks/useVideoGeneration.js` | 改送 `storyboard`，移除優化步驟與 `originalPrompt` |

### 8.2 版面

- **網頁版**（`lg` 以上）：
  - 沿用影片頁的對話欄加點狀畫布。
  - 有分鏡草稿時，畫布換成分鏡板；生成中與完成時再切回影片預覽。
  - 預覽上方有「分鏡」按鈕，可以回到分鏡板。
- **手機版**（`lg` 以下）：
  - 對話串流加底部輸入列。
  - 分鏡板改成可拖曳的底部面板，有半開與全開兩段。拖曳 1:1 跟手，放開後依速度選擇停在哪一段，再交給彈簧動畫；拉過邊界時有逐漸變大的阻力。
  - 點分鏡卡會開啟全螢幕編輯；時間軸改成可橫向捲動的縮圖列。

### 8.3 動畫

| 情境 | 規格 |
|---|---|
| 分鏡板展開 | 從「生成分鏡」按鈕的位置展開，彈簧動畫，阻尼 1.0、反應時間 0.35 秒 |
| 擬稿骨架卡 | 逐張淡入並上移 8px，間隔 40ms |
| AI 修改的幕 | 背景高亮閃動一次（600ms），並出現「AI 已修改」標籤 |
| 拖曳排序 | 按住時放大到 `scale(1.02)` 並加陰影；其他卡片以彈簧動畫讓位 |
| 按下按鈕 | `scale(.97)` |
| `prefers-reduced-motion` | 只保留淡入淡出 |

UI 完成後，依序以 emil-design-eng、apple-design、find-animation-opportunities、animation-vocabulary 審視，並用 verify-pixora 實機截圖驗證。

## 9. 分階段

| 階段 | 內容 | 依賴 |
|---|---|---|
| 0. 實測（部分待補） | 圖生影片搭配 `multi_prompt`、尾幀接續已上線驗證；待補：Kling `multi_prompt` 的幕數與單幕字數上限、Foundry 多鏡頭與 `elements` 實際計費方式（供後台成本監視使用）、Azure AI Speech 台灣中文語音與字詞邊界事件 | — |
| 1. 分鏡 agent（已實作） | `api/video-storyboard`（背景工作與推論進度）、`videoStoryboard.js` 驗證、`compileStoryboard`（Kling 多鏡頭與 MiniMax 合併）、migration `036`／`039`／`040`、分鏡板與摘要卡、移除 `api/video-prompt`、依腳本整理（貼上文字，4.4）、後台使用者的「不限額」開關（6.8） | 0 |
| 2. 角色與產品參考（已實作） | `global.characters`、上傳正面圖與參考圖、Kling `elements` 與 `@ElementN` 轉換、分鏡卡的 `@角色` 標籤；產品也以同樣方式固定外觀；MiniMax 不送參考圖，只把描述寫進提示詞（見第 5 節）。`elements` 只在 Kling 有首影格（圖生影片）時使用，其餘情況角色以文字描述送出，送出列標示實際模式；agent 不能修改角色，伺服器會還原使用者的角色；上傳圖片保留 48 小時，過期時明確回錯 | 1 |
| 3. 長片拆段與組合服務（核心已上線，收尾已實作、待部署） | 已部署：`ca-video-render`（`/last-frame`、`/render` 串接）、`planSegments` 分段與 `cut`（整支最長 120 秒、每段最多 6 幕）、`video_projects`／`video_renders`、分段網格預覽、單段重試、單段修改並沿用未改動分段（`042`）、創作紀錄自動儲存與續作（`041`）、腳本文件匯入（DOCX／MD／TXT、內建範本、`references`、「設為首影格」）及來源文件（DOCX／PDF／MD／TXT）擬分鏡。此次收尾：參考圖產生乾淨首影格、建立或加入角色、桌面與手機時間軸排序（8.1）、後台成本與用量監視（6.8、`043`） | 1 |
| 3.5. 基礎體驗與效能優化（已實作、待部署） | 工作區串流播放、有限並行與送出限速、後端提供尾幀、取消排隊分段、多段自動合併入庫（9.1、`044`） | 3 |
| 4. 旁白字幕與靜態圖幕（合併推進） | 一次定案 `ca-video-render` 時間軸合成 schema：整合 `narration`、`onScreenText`、`global.subtitles` 與 `source: "image"`（上傳圖片、文件參考圖或既有圖片任務）、直接切換與 0.5 秒交叉淡化、Azure AI Speech 台灣中文 TTS、依語音長度反推秒數並重排分段、ASS 字幕燒錄（Noto Sans TC）、MiniMax 原生音軌壓低／靜音、匯出 `.srt` | 0、3.5 |
| 5. 實拍影片素材與品牌套件 | `source: "video"`（螢幕錄影或實拍片段）、`brand_kits`（Logo 浮水印、片頭片尾樣板、授權背景音樂與旁白音量閃避） | 4 |
| 6. 簡報轉影片與文件預設靜態幕 | 在既有 `draft`（帶 `uploadId`）擴充 PPTX 解析與 `speaker_notes` 轉旁白，並改為預設產出低成本 `source: "image"` 幕、僅在需動態示範處標記 `generate` | 4 |
| 7. 模型原生對白與音效 | `dialogue[]`、`sound`；只支援中文與英文，其他語言在 UI 提醒；`voice_id` 綁定另行評估。主要用於品牌與產品短片 | 1 |

第 2 階段以後都會擴充第 3 節的格式，不另外建立第二套格式。將「旁白字幕」與「靜態圖幕（`source: "image"`）」合併於第 4 階段推進，可一次定案組合服務的時間軸規格，讓教育訓練與 SOP 長片及早以「靜態步驟圖＋旁白字幕」為主、少量動態生成幕為輔，避免全片動態生成的高成本與畫面文字失真；第 5、6 階段再補齊螢幕錄影、品牌套件與簡報轉影片。

### 9.1 階段 3.5：基礎體驗與效能優化

此次實作涵蓋以下五項。部署新版 API 前，須依序套用 `043_video_usage.sql` 與 `044_video_queue_controls.sql`。

1. **串流播放**：工作區和素材中心依分段或專案 ID 取得一小時唯讀 SAS，支援 HTTP Range；創作紀錄不保存播放網址，下載仍走獨立路由。
2. **有限並行**：每個 API 執行個體最多同時處理 3 個影片工作。所有執行個體共用資料庫中的每租戶、每模型送出名額；等待名額不消耗重試次數。同場景接續仍需等前一段完成。
3. **接著生成**：`POST /api/video-jobs/:id/last-frame` 從使用者有權存取的成功分段重用或擷取尾幀，回傳 PNG 上傳識別碼與小尺寸預覽，不依賴瀏覽器擷取或重新上傳。
4. **取消排隊**：`POST /api/video-projects/:id/cancel` 取消仍在排隊的分段並釋放每日額度。已開始送出的分段繼續執行及回報結果，不向供應商送取消請求，也不承諾退費。
5. **自動合併入庫**：多段專案全數成功時自動排入 `video_renders`，包括全數沿用的專案。合併完成與新增歷史紀錄在同一筆交易中寫入，不依賴工作區保持開啟；失敗仍可下載成功分段並重試合併。

## 10. 風險與待驗證

| 項目 | 處理 |
|---|---|
| 秒數不保證精準 | 時間軸上的秒數標示為「約」；UI 不承諾在指定的秒數切換 |
| Kling 多鏡頭的幕數上限、秒數加總規則 | 第 0 階段送真實請求確認，再修正第 3 節 |
| 多鏡頭的計費方式可能不同 | 第 0 階段確認計費方式，後台成本監視依此統計 |
| MiniMax 合併提示詞的效果 | 準備 3 組固定測試分鏡，比較合併提示詞和單段描述 |
| agent 修改時動到沒指定的幕 | 後端逐字比對 `changedShotIds` 以外的幕；若被改到就回 502，不靜默套用 |
| 長片串接需要 ffmpeg | 由獨立的 `services/video-render-service` 處理（6.6），App Service 不安裝 ffmpeg |
| 段落之間的接縫（色調、動作跳動） | 同一場景用最後一格接續；第 0 階段實測接縫品質；場景轉換處用 `cut` 避開接續 |
| Kling 生成慢，長片可能超過 30 分鐘 | 不同場景平行送出；進度以專案為單位顯示；工作壽命依段數設定 |
| 成本隨片長快速增加 | 預設以圖片、簡報頁、螢幕錄影為主，只有需要動態的幕才生成；以每日任務額度限制用量，需要時由管理員個別開啟不限額；管理員在後台監視成本 |
| 模型生成的繁中字錯字 | 畫面文字一律走 `onScreenText` 與字幕疊加，不交給模型 |
| 旁白與字幕不同步 | 字幕時間取自語音合成的邊界事件，不用字數估算 |
| 腳本原文超過提示詞上限 | 送出前依轉換後的文字檢查長度；agent 只濃縮超過的幕並保留原文，使用者可以比對與還原 |
| 腳本被 agent 改寫或切錯 | 後端比對沒有濃縮的幕必須是原文的連續片段；DOCX 的幕數與順序必須等於解析結果 |
| 腳本引用模型看不到的參考圖 | 4.3 的提醒；參考圖要明確設為首影格或角色參考才會送出 |
| 腳本的參考圖是多格拼圖或附中文標註 | 不直接當首影格；提供「產生首影格」，以既有參考圖生圖流程產生乾淨畫面 |
| 腳本在短時間內塞進太多動作 | `shotNotes` 建議拆幕；不自動拆，由使用者決定 |

## 11. 參考

- Kling，[How to Create AI Videos](https://kling.ai/blog/how-to-video?tab=video-creation)
- Kling，[Script to Video AI](https://kling.ai/feature/script-to-video-ai)
- Kling，[AI Video Prompt Guide](https://kling.ai/blog/ai-video-prompt?tab=video-creation)
- fal，[Kling V3 Pro Image-to-Video API](https://fal.ai/models/fal-ai/kling-video/v3/pro/image-to-video/api)、[Text-to-Video API](https://fal.ai/models/fal-ai/kling-video/v3/pro/text-to-video/api)
- fal，[MiniMax H3 Max Text-to-Video API](https://fal.ai/models/minimax/h3-max/text-to-video/api)
- Microsoft，[Azure AI Speech 文字轉語音](https://learn.microsoft.com/azure/ai-services/speech-service/text-to-speech)
