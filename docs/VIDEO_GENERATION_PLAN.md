# 影片生成功能計畫：Microsoft Foundry「fal MiniMax H3 Max」

> 文件狀態：已上線（後續分鏡設計系統、長片拆段與優化路線圖統一見 [VIDEO_STORYBOARD_AGENT_PLAN.md](./VIDEO_STORYBOARD_AGENT_PLAN.md)）
> 建立日期：2026-11-23；實測日期：2026-11-23（結果見第 8 節）；更新日期：2026-11-27
> 範圍：在 Pixora 新增文字轉影片與圖片轉影片，推論使用 Microsoft Foundry 上 fal 提供的 MiniMax H3 Max（預覽）
> 取代：先前「自架 Wan 2.2＋Azure Container Apps Serverless GPU」的提案

## 1. 需求與決策

| 項目 | 第一版 |
|---|---|
| 生成方式 | 文字轉影片（t2v）、圖片轉影片（i2v，首影格；或同時指定首尾影格） |
| 模型 | **MiniMax H3 Max**（快、便宜、文字較準）與 **Kling V3 Pro**（畫質與動態較佳、慢）；兩者參數不同，由程式內的「模型家族」定義 |
| 不做 | reference-to-video、自訂音訊輸入、H3 Max Turbo、LTX |
| 入口 | 新增「影片創作」分頁；既有圖片（預覽、素材中心）提供「轉成影片」 |
| 介面形式 | **串流式**（已決定）：左側工作串流＋輸入框，右側畫布播放；版面借用對話創作，但不做 LLM 對話，也不重用圖片的 agent 與版本邏輯 |
| 提示詞 | 由分鏡 agent 產生結構化分鏡，使用者確認後送出；見 [VIDEO_STORYBOARD_AGENT_PLAN.md](./VIDEO_STORYBOARD_AGENT_PLAN.md) |
| 模型選擇 | 使用者在影片分頁自己選模型；表單只顯示該模型支援的選項（秒數、解析度、比例、音訊） |
| 模型目錄 | 獨立的租戶 `video_models` 目錄與影片政策，不與圖片目錄混用 |
| 驗證 | API key，以 `secretCrypto.js` 加密存在模型目錄（比照圖片模型）；管理回應只回 `hasApiKey`。不採用 Managed Identity |
| 音訊 | H3 Max 一律含音軌；Kling 提供「含音訊」開關，預設關閉 |
| 用量控制 | 管理員設定每個模型的秒數與解析度上限、每人每日額度、逐一開放給使用者 |
| 歷史 | 影片納入歷史紀錄與素材中心 |
| 法遵 | 組織已確認可接受資料出境到 fal |

## 2. Foundry fal 串接方式

### 2.1 前置作業（Azure Portal）

1. 訂閱 → **Preview features** → 註冊 `Fal.EnableDeploy`（需要 Subscription Owner／Contributor，最多約 30 分鐘）。
2. Foundry 入口網站 → Models → 部署 **MiniMax H3 Max**（Global Standard PayGo）與 **Kling V3 Pro**（Data Zone Standard，資料在美國資料區處理）；需要 Foundry Owner。目前 `uems-ai-foundry-resource` 已有 `Fal-MiniMax-H3-Max` 與 `Fal-Kling-V3-Pro` 兩個部署。
3. 取得資源金鑰，到 Pixora 管理後台的影片模型目錄新增模型時貼上（加密保存，不放在 App Service 設定）。

### 2.2 API 流程（佇列式、非同步）

驗證：請求標頭 `api-key: <資源金鑰>`（已實測；只認這個標頭名稱，`Ocp-Apim-Subscription-Key` 與 `Authorization: Bearer <金鑰>` 都回 401）。送出、輪詢、取結果、下載 `video.url` 都要帶。

| 步驟 | 請求 | 回應重點 |
|---|---|---|
| 送出 | `POST {base}/{route}/text-to-video` 或 `/image-to-video`，body 帶 `"model": "<部署名稱>"` | `request_id` |
| 查詢狀態 | `GET {base}/{route}/requests/{request_id}/status` | `status`：`IN_QUEUE`／`IN_PROGRESS`／`COMPLETED` |
| 取得結果 | `GET {base}/{route}/requests/{request_id}` | `video.url`、`content_type`、`file_size` |
| 下載 | `GET {video.url}`（需要 `api-key`） | mp4 |

`{route}`：H3 Max 為 `minimax/h3-max`，Kling V3 Pro 為 `kling/v3/pro`。

`{base}` 為 `https://{resource}.services.ai.azure.com/providers/falai/v1`。**實測確認必須有 `/v1`**：沒有 `/v1` 的路徑回 400 `unknown_model`。

### 2.3 輸入參數

**模型家族對照**（程式內定義，目錄只記錄部署與上限）

| | H3 Max（`minimax-h3-max`） | Kling V3 Pro（`kling-v3-pro`） |
|---|---|---|
| 解析度 | `480P`／`768P`／`1080P` | 固定 1080P，沒有此參數 |
| 秒數 | 0.92–15（Pixora 只用整數秒） | 整數 3–15，**送出時要是字串** |
| t2v 比例 | `21:9`、`16:9`、`4:3`、`1:1`、`3:4`、`9:16` | `16:9`、`9:16`、`1:1` |
| i2v 首影格欄位 | `image_url` | `start_image_url` |
| 尾影格欄位 | `end_image_url` | `end_image_url` |
| 音訊 | 一律含音軌 | `generate_audio`（Pixora 預設 `false`） |
| 固定參數 | `prompt_expansion_mode: "disabled"`、`enable_safety_checker: true` | `enable_safety_checker: true` |
| 預期耗時（5 秒） | 約 20–30 秒 | 約 160–310 秒 |

H3 Max 參數詳細：

| 參數 | 適用 | 說明 |
|---|---|---|
| `prompt` | 全部 | 必填 |
| `duration` | 全部 | 0.92–15 秒，預設 5；實際輸出可能多約 0.7 秒 |
| `resolution` | 全部 | `480P`／`768P`／`1080P`，預設 `768P`；1080P 由 768P 潛空間精修而來 |
| `seed` | 全部 | 選填 |
| `enable_safety_checker` | 全部 | 預設 `true`，Pixora 固定開啟 |
| `prompt_expansion_mode` | 全部 | 必填；Pixora 固定 `disabled`（已有自己的提示詞優化，也能降低延遲並讓結果可預期） |
| `aspect_ratio` | t2v | `21:9`、`16:9`、`4:3`、`1:1`、`3:4`、`9:16` |
| `image_url` | i2v | 首影格；HTTP(S) URL 或 base64 data URI；畫面比例跟著圖片走 |
| `end_image_url` | i2v | 尾影格（選填） |

暫不使用：`target_audio_url`、`sync_mode`。

### 2.4 限制

| 項目 | 內容 |
|---|---|
| 狀態 | 公開預覽，沒有 SLA，API 可能變動 |
| 部署型別 | 只有 Global Standard PayGo，資料可能在任何區域處理 |
| 速率 | Free tier 為 0 RPM；Tier 1–4 只有 **2 RPM**；Tier 5–7 為 40 RPM。實測的實際行為見第 8 節 |
| 規格 | 0.92–15 秒；480P／768P／1080P |
| 既有 fal 帳號 | 不能沿用，必須重新建立 Foundry 部署 |

## 3. 風險

| 風險 | 影響 | 對策 |
|---|---|---|
| 資料出境到 fal，不適用 Microsoft Product Terms／DPA | 法遵 | 組織已接受；UI 提示使用者；部署文件註明 |
| 送出額度很低（官方 2 RPM），多人同時使用會收到 429 | 使用者看到失敗 | 輪詢不計入額度（已實測）；worker 全域送出節流，收到 429 時依 `retry-after-ms` 退避後再送；需要時申請升級 tier |
| 下載網址位於 Foundry 同一主機且必須帶 `api-key` | 金鑰外洩 | 只接受主機等於模型 endpoint 的網址，且路徑須以 `/providers/falai/v1/assets/` 開頭；否則視為失敗，不對其他主機送出金鑰 |
| 整個 Foundry 資源共用一把金鑰（不只這兩個部署） | 金鑰外洩影響範圍大 | 加密保存、管理回應只回 `hasApiKey`、不寫入日誌；需要時輪替金鑰並在後台更新 |
| Kling 部署在 US Data Zone，資料在美國資料區處理；且比 H3 慢 6–10 倍 | 法遵與等待時間 | UI 與部署文件註明；前端依模型顯示預期耗時 |
| 結果網址的有效期未知（實測 5 分鐘後仍有效） | 遺失成品 | 狀態變成 COMPLETED 後立刻轉存到 Blob |
| i2v 的圖片用 data URI 傳入 | 請求本體變大 | 實測 4–50 MB 的請求本體都能通過；仍用 sharp 縮圖並轉 JPEG，限制在數 MB 內 |
| 成品含 AAC 音軌，長度比要求多約 0.3–0.7 秒 | 與使用者期待不同 | UI 註明包含配樂；顯示實際長度，不承諾精確秒數 |
| 送出成功、但 `request_id` 還沒寫進 DB 時 crash | 重送造成重複計費 | 每個階段分開持久化；送出前先標記 `submitting`；鎖逾時時直接標記失敗，不重新送出 |
| 安全審查擋下 | 使用者看到失敗 | 把 fal 的審查錯誤對應成明確錯誤碼與訊息 |
| 單價依秒計費（fal 公告 2026-11-16 起標準價：480P $0.05、768P $0.08、1080P $0.16 每秒；Foundry 實際帳單未驗證） | 成本失控 | 預設 768P／5 秒（約 $0.40）；用額度與上限控制；上線前用 Cost Management 核對實際帳單 |
| iOS／Safari 播放需要 Range 或攜帶驗證 | 無法播放 | 前端以 `apiGetBlob` 取得影片，再交給 object URL 播放，與現有圖片作法相同 |
| 1080P 是放大結果，耗時更長 | 期待落差 | UI 標示「高畫質（較慢）」，管理員可以關閉 |

## 4. 整體架構

```
前端「影片創作」/「轉成影片」
  │ POST /api/video-jobs           → 202 { jobId }
  │ GET  /api/video-jobs/:id       （輪詢）
  │ GET  /api/video-jobs/:id/video （mp4）
  ▼
App Service（Express API＋內建 worker）
  api/video-jobs/index.js     驗證、權限、額度、建立工作
  api/_shared/videoJobs.js    狀態機與 worker（與圖片 worker 分開）
  api/_shared/foundryFal.js   api-key、submit／status／result、安全下載
  api/_shared/videoModelFamilies.js  模型家族：route、能力、參數組裝（H3 Max／Kling）
  api/_shared/videoModels.js  租戶影片模型目錄與政策
  ▼
Foundry（fal）──► 下載 mp4 ──► Blob videos/jobs/<jobId>/<attempt>.mp4
```

沿用圖片工作的模式（202＋jobId、PostgreSQL 佇列、`FOR UPDATE SKIP LOCKED`、attempts 守衛、Blob 儲存、前端輪詢），不需要另外架 GPU、佇列或容器。

### 4.1 工作狀態機

對外狀態維持 `queued`／`processing`／`succeeded`／`failed`；內部用 `phase` 欄位區分送出與輪詢。

1. claim `queued` 工作 → 設 `phase=submitting` → 送出 → 寫入 `provider_request_id`、`phase=polling`、`next_poll_at`。
2. claim 到了輪詢時間的 `polling` 工作 → 查詢狀態：
   - `IN_QUEUE`／`IN_PROGRESS`：延後下次輪詢。
   - `COMPLETED`：取結果、下載、上傳 Blob，再以 attempts 守衛標記 `succeeded`。
   - 失敗：對應錯誤碼並標記 `failed`。
3. 送出前的暫時性錯誤（408／429／5xx）可以重試；拿到 `request_id` 後只重試輪詢與下載，**絕不重新送出**。
4. 工作總壽命超過上限（30 分鐘）時標記 `worker_timeout`；Kling 實測最慢約 5 分鐘，前端輪詢逾時同樣以 30 分鐘為準。
5. 全域送出節流：同一模型每分鐘的送出數不超過政策設定（預設 2）；收到 429 時依 `retry-after-ms` 退避。

## 5. 資料庫（`035_video_generation.sql`）

| 物件 | 內容 |
|---|---|
| `video_models` | tenant_id、model_key、label、family（`minimax-h3-max`／`kling-v3-pro`，CHECK）、endpoint（限 `*.services.ai.azure.com`）、deployment_name、加密的 api_key、max_duration_seconds、max_resolution（只對 H3 有意義）、allow_audio、建立與更新者、時間戳 |
| `tenant_video_settings` | allowed_models、daily_quota_per_user、submits_per_minute |
| `users.video_enabled` | `boolean NOT NULL DEFAULT false` |
| `video_generation_jobs` | 比照 `009_image_generation_jobs.sql`，加上 model_key、mode（`t2v`／`i2v`）、phase、provider_request_id、next_poll_at、duration_seconds、resolution（可為 NULL）、aspect_ratio、generate_audio、首尾影格來源（upload 或已成功的圖片工作）、result_blob_name、result_mime_type、result_size_bytes |
| `history` | 新增 `video_job_id`；`image_url` 改為可為 NULL，加 CHECK 確保圖片與影片只有一種；`source` CHECK 加入 `'video'` |

CI/CD 不會執行 migration，部署前要手動執行：

```powershell
node api/scripts/migrate.cjs 035_video_generation.sql
```

## 6. 後端

| 檔案 | 責任 |
|---|---|
| `api/_shared/foundryFal.js` | 以 `api-key` 標頭呼叫；submit／status／result；安全下載（主機必須等於模型 endpoint，路徑須以 `/providers/falai/v1/assets/` 開頭）；依 `error_type` 分類錯誤；錯誤只回經過整理的訊息，不帶出供應商回應內容 |
| `api/_shared/videoModelFamilies.js` | 每個家族定義 route、能力（秒數範圍、解析度、比例、是否可開音訊）、請求 body 組裝、預估耗時；新增模型只需新增家族 |
| `api/_shared/videoModels.js` | 目錄驗證、endpoint 正規化、政策；有執行中工作時禁止修改連線或刪除（比照 `assertNoActiveImageWork`） |
| `api/_shared/videoJobs.js` | 狀態機、節流、每日額度（查 DB：當日非 failed 工作數；現有記憶體型 `rateLimit.js` 擋不住成本）、worker |
| `api/video-jobs/index.js` | `POST`、`GET :id`、`GET :id/video`；重用 auth、rate limit、identity、HTTP helper |
| `api/video-storyboard/index.js` | 分鏡擬稿、修改、依腳本整理與檢查；見分鏡 agent 計畫 |
| `api/admin/index.js` | `video-models`、`video-model-tests`、`video-settings`；使用者 `video_enabled` 開關 |
| `api/me/index.js` | 回傳 `videoEnabled`、剩餘額度、公開影片模型資訊 |
| `api/server.js`、`api/openapi` | 註冊路由、啟動影片 worker、更新 API 文件 |
| `api/history` | 寫入與讀取支援 `videoJobId`（一般歷史與管理員歷史） |

## 7. 前端

- `InfographicGenerator`：新增 `video` 分頁「影片創作」，只有 `videoEnabled` 時顯示；手機底部導覽標籤維持單行。
- 版面（串流式）：`lg:grid-cols-[minmax(460px,46%)_minmax(0,1fr)]`，左側串流欄約佔一半、右側為點狀畫布；對話欄寬度參考一般影片 agent 工具的近 1:1 分割，設定列不需橫向捲動。無紀錄時為置中輸入框＋建議提示＋最近影片。手機版（`lg` 以下）串流與輸入框同頁，點影片卡片進全螢幕播放。
- `src/components/video/`：
  - `VideoWorkspace`：串流欄＋畫布；只重用對話創作的外觀元件（`ChatComposer`、`ChatSettingsBar`、`ChatThread` 樣式），不重用 agent 與圖片版本邏輯。
  - 工作串流：每回合為「使用者氣泡（描述＋設定 chips）→ 分鏡摘要卡 → 影片卡片（進度或縮圖）→ 動作列」。可同時送出多支，各自顯示排隊與進度，可單獨取消。
  - 動作列：重新生成、改一句再試、接著生成（以最後一格當首影格）、下載。
  - 輸入框：首影格、模型、比例（有首影格時隱藏）、秒數、畫質（只有 H3）、含音訊（只有 Kling）、剩餘額度（不限額的使用者顯示「不限額」）。
  - 輸入框下方不顯示說明文案（影片文字與 fal 的注意事項見本文件，不放在 UI）。
  - 畫布：`<video controls playsInline>`、下載、存到素材中心。
  - 動畫：新回合淡入上移 8px、進度條、按下 `scale(.97)`、選項列摺疊；不做完成撒花、卡片 stagger、打字機；`prefers-reduced-motion` 只留 opacity。
- `src/hooks/useVideoGeneration.js`（管理多個並行工作）；`src/services/aiService.js` 新增 `createVideoJob`、`getVideoJob`、`waitForVideoJob`（逾時 30 分鐘，顯示排隊中、生成中、轉存中的文案）、`downloadVideo`。
- 「轉成影片」：圖片預覽與素材中心的動作，帶 `sourceImageJobId` 切換到影片分頁。
- 素材中心、歷史紀錄與管理後台歷史：依 `videoJobId` 顯示影片卡片，點開播放。
- 管理後台：影片模型目錄（含連線測試）、影片政策、使用者開關。
- UI 完成後經過 emil-design-eng、apple-design、find-animation-opportunities、animation-vocabulary 審視，並用 verify-pixora 實機截圖驗證。

## 8. 分階段

1. **Spike（已完成）**：結果見下方「實測結果」。
2. **後端（已上線）**：migration、`foundryFal.js`、`videoModels.js`、`videoJobs.js`、`/api/video-projects` 與 `/api/video-jobs`、管理 API、歷史。
3. **前端（已上線）**：影片分頁、「轉成影片」、素材中心 SAS 串流播放、歷史與管理後台。
4. **後續演進**：結構化分鏡、長片拆段與組合服務、現行體驗與效能優化（工作區串流、worker 並行、後端尾幀重用、取消機制、自動合併入庫）及旁白字幕路線圖，統一維護於 [VIDEO_STORYBOARD_AGENT_PLAN.md](./VIDEO_STORYBOARD_AGENT_PLAN.md)。

### 實測結果（2026-11-23）

環境：Foundry 資源 `uems-ai-foundry-resource`（eastus2），部署名稱 `Fal-MiniMax-H3-Max`（Global Standard）。使用 `az account get-access-token --scope https://cognitiveservices.azure.com/.default` 取得的 Entra Bearer，帳號持有 `Foundry User` 角色。`Fal.EnableDeploy` 預覽功能已是 `Registered`。

**已驗證**

| 項目 | 結果 |
|---|---|
| 路徑 | `…/providers/falai/v1/minimax/h3-max/…` 成功；沒有 `/v1` 回 400 `unknown_model` |
| 驗證 | Entra Bearer 與資源 `api-key` 標頭都可用（`Foundry User` 角色足夠）；正式採用 `api-key`，詳見第 1、2.2 節 |
| 送出回應 | `request_id`、`status`（`IN_QUEUE`）、`queue_position`、`status_url`、`response_url`、`cancel_url` |
| 輪詢 | `status` 為 `IN_QUEUE`→`IN_PROGRESS`→`COMPLETED`；**輪詢不計入 RPM**（額度用完後仍回 200） |
| 速度 | 480P、2 秒的影片約 15 秒完成（`timings.inference` 約 0.9 秒） |
| 結果 | `{video:{url,content_type:"video/mp4",file_name,file_size},timings}` |
| 下載 | `video.url` 在同一 Foundry 主機：`/providers/falai/v1/assets/{request_id}/{asset_id}`；**不帶 Bearer 回 401，帶 Bearer 回 200**；支援 `Range`（回 206）；5 分鐘後仍可下載 |
| 成品規格 | H.264、24 fps、**含 AAC 音軌**；640×360 的首影格 → 832×480；要求 2 秒 → 實際 2.34 秒 |
| i2v | `image_url` 的 base64 JPEG data URI 可用；首＋尾影格（`image_url`＋`end_image_url`）可用 |
| 請求大小 | 約 4、10、25、50 MB 的請求本體都能通過閘道並到達 fal 的欄位驗證 |
| 存取隔離 | 不存在的 `request_id` 回 404 `{"detail":"not found"}` |

**錯誤格式（與 Azure 標準的 `{error:{code,message}}` 不同，要同時處理）**

| 情況 | 回應 |
|---|---|
| 參數驗證失敗 | 400 `{"detail":"<pydantic 錯誤 JSON 字串>","error_type":"schema_validation_error"}` |
| 部署名稱錯誤 | 400 `{"detail":"No deployment with the specified name was found","error_type":"wrong_deployment_name"}` |
| 超出速率 | 429 `{"detail":"rate limit exceeded","error_type":"rate_limit_exceeded"}`，標頭 `retry-after-ms`（實測約 14–17 秒） |
| 閘道層錯誤 | 含 `x-ratelimit-limit-requests`／`remaining`／`reset` 標頭與 Azure 風格的 `error` 物件 |

**速率行為**：文件寫 2 RPM，但 2 秒內連送 3 個請求都成功，第 4 個起才收到 429，所以限流是有突發額度的視窗，而不是嚴格的每分鐘 2 個。實際上限仍以 `retry-after-ms` 為準，不要在程式裡寫死數字。

**長片與高畫質（2026-11-23 補測，兩支同時送出）**

| 規格 | 耗時 | 成品 |
|---|---|---|
| 15 秒、768P、16:9 | 約 31 秒 | 1344×768、實際 15.1 秒、**33 MB** |
| 5 秒、1080P、16:9 | 約 23 秒 | 1920×1080、實際 5.18 秒、**21 MB** |

- 兩者都含 AAC 音軌、24 fps，耗時遠低於 30 分鐘的工作壽命上限。
- 檔案很大（約 2–4 MB／秒）：下載與轉存 Blob 要用串流，不可整檔讀進記憶體；前端播放要考慮載入時間與流量。
- 15 秒 768P 約 $1.20、5 秒 1080P 約 $0.80（依 fal 公告價）。

**繁體中文字（2026-11-23 補測）**

- 提示詞明確寫出文字（「珍珠奶茶」「歡迎光臨 台北夜市」）：t2v 的招牌字完全正確。
- 首影格已有正確繁中字（i2v）：3 秒內字形保持不變。
- 沒有指定文字、由模型自行生成的背景招牌（夜市場景）：出現看似中文、實際不成字的亂碼。
- 結論：短而明確的字可行；要避免亂碼，提示詞要明確寫出每一段要出現的字，並避免讓畫面出現大量未指定的招牌。UI 提示使用者「影片中的文字請寫進提示詞，或用已含文字的圖片當首影格；背景小字可能失真」。較長文字、小字、長片（>5 秒）是否仍保持正確，尚未測。

### Kling V3 Pro 實測（2026-11-23，`Fal-Kling-V3-Pro`）

部署：`DataZoneStandard`（US Data Zone，不是 Global Standard）。同一個資源與 `api-key`，路徑為 `…/providers/falai/v1/kling/v3/pro/{text-to-video|image-to-video}`（沒有 `/v1` 同樣回 `unknown_model`）。流程、status／result 格式、`video.url` 位於同一 Foundry 主機皆與 H3 Max 相同；但結果沒有 `timings`。

與 H3 Max 的差異：

| 項目 | H3 Max | Kling V3 Pro |
|---|---|---|
| 解析度 | `resolution` 可選 480P／768P／1080P | **沒有此參數，固定 1920×1080** |
| 秒數 | 0.92–15 的數字 | **字串列舉 `"3"`–`"15"`**（只能整數秒，最短 3 秒） |
| i2v 首影格欄位 | `image_url` | `start_image_url`（尾影格仍是 `end_image_url`） |
| 比例（t2v） | 21:9、16:9、4:3、1:1、3:4、9:16 | 16:9、9:16、1:1 |
| 音訊 | 一律含 AAC | `generate_audio` 預設 true；設 false 則成品沒有音軌 |
| 其他 | `prompt_expansion_mode` 必填 | `negative_prompt`、`cfg_scale`、`multi_prompt`（多鏡頭）、`shot_type`、`elements` |
| 速度（5 秒） | 約 20–30 秒 | **約 160–310 秒**（三支同時送出，最慢 5 分鐘以上） |
| 檔案（5 秒、1080P） | 約 21 MB | 約 10–24 MB |

繁體中文字：

- t2v 提示詞明確寫出「珍珠奶茶」「歡迎光臨 台北夜市」：**字形錯誤**（成品變成「琮珠茶茶」「歎迎光臨 台佇夜市」），比 H3 Max（完全正確）差。
- i2v 首影格已有正確繁中字：5 秒內字形保持不變。
- 夜市背景招牌仍然是不成字的亂碼，與 H3 Max 相同；畫面寫實度與光影明顯較好。

結論：Kling 適合畫質與動態，但不適合「由模型自己生成文字」；需要正確文字時，仍用 i2v 搭配已含文字的首影格。Kling 的耗時是 H3 的 6–10 倍，工作壽命上限與輪詢逾時必須以此為準（至少 15 分鐘以上）。

**尚未驗證**

- 安全審查被擋時的回應格式（沒有故意送違規內容）。
- 取消（`cancel_url`）的行為。
- 結果網址的實際有效期上限。
- Foundry 實際計費與 fal 公告單價是否一致。
- 以 `api-key` 標頭下載 `video.url` 已驗證可用（200）。
- 圖片轉影片時過大解析度或尺寸比例異常圖片的限制。

**對設計的影響**

- 下載一律只對同一 Foundry 主機附 `api-key`，並檢查路徑前綴，不再需要「其他主機」的分支。
- 錯誤分類要讀 `error_type`：`schema_validation_error`、`wrong_deployment_name` 是不可重試；`rate_limit_exceeded` 要依 `retry-after-ms` 退避後重試；只有送出階段可以重試，已取得 `request_id` 後只重試輪詢與下載。
- 因為輪詢不計額度，輪詢間隔可以放心用 3–5 秒；全域節流只需要管送出。
- 模型目錄不需要保存 API 金鑰；目錄只存 endpoint 與部署名稱即可（維持原設計）。

## 9. 參考

- 後續提案：[分鏡 agent 與影片設計系統](./VIDEO_STORYBOARD_AGENT_PLAN.md)（取代本文件的 `api/video-prompt` 提示詞優化）
- Fal models on Microsoft Foundry（preview）：<https://learn.microsoft.com/azure/foundry/how-to/fal-ai-models/enable-fal-models>
- MiniMax H3 Max text-to-video API schema：<https://fal.ai/models/minimax/h3-max/text-to-video/api>
- MiniMax H3 Max image-to-video API schema：<https://fal.ai/models/minimax/h3-max/image-to-video/api>
- fal Terms of Service：<https://fal.ai/legal>
