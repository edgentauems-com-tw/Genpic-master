# Azure Static Web Apps + App Service 部署指南

本專案採用 **Azure Static Web Apps (SWA) + Azure App Service** 分離部署：

- SWA 託管 React/Vite 產出的 `dist/`
- App Service 執行 `api/server.js`
- SWA 的 `/api/*` 代理到已連結的 App Service

## 1. 專案部署結構

- 前端根目錄：`/`
- API 目錄：`/api`
- API 入口：`api/server.js`
- 前端輸出：`dist`
- 正式環境 API base URL：`/api`

`api/server.js` 會將既有 Azure Function handlers 轉成 App Service HTTP routes，因此不需要重寫 endpoint 商業邏輯。`function.json` 與 `host.json` 仍保留供 Functions 本機/回滾使用。

## 2. 建立 App Service

1. Azure Portal → **App Services** → **Create** → **Web App**。
2. **Publish** 選 `Code`。
3. Runtime 選 **Node.js 22 LTS / Linux**。
4. 區域建議與 SWA、PostgreSQL、Storage 相同。
5. Startup command 使用 `npm start`。
6. 在 **Configuration** → **Application settings** 設定 backend settings。
7. 敏感值使用 Key Vault reference 或 App Service secrets，不要提交到 Git。
8. 在 **Authentication** 中停用 App Service Authentication / Easy Auth，或允許未驗證請求；Pixora BFF 會自行處理 Entra、Google、session 與 CSRF，不可讓平台的 `RedirectToLoginPage` 先攔截 `/api/*`。

至少確認以下設定存在：

- `DATABASE_URL`、`DATABASE_SSL`
- `AZURE_STORAGE_ACCOUNT`、`AZURE_STORAGE_KEY`、`BLOB_CONTAINER_DEFAULT`
- `AZURE_EMBEDDING_ENDPOINT`、`AZURE_EMBEDDING_API_KEY`、`EMBEDDING_MODEL=embed-v-4-0`（風格向量；`AZURE_EMBEDDING_ENDPOINT` 必須指到 Foundry 模型推論路徑，例如 `https://<resource>.services.ai.azure.com/models`，或部署頁複製的完整 Target URI；只填資源根網域會回 404）
- `SECRET_ENCRYPTION_KEY`（64 字元 hex，代表 32 bytes；加密圖片／分析模型 API 金鑰與 LINE token）
- `BLOB_CONTAINER_GENERATED=generated`
- `AZURE_TENANT_ID`、`AZURE_CLIENT_ID`、`AZURE_CLIENT_SECRET`、`GOOGLE_CLIENT_ID`
- `ENTRA_REDIRECT_URI=https://<your-swa-domain>/api/auth/entra/callback`
- `AUTH_SESSION_SECRET`（至少 32 bytes 的隨機 secret）
- `AUTH_DISABLED=false`
- `CORS_ALLOW_ORIGIN=https://<your-swa-domain>,http://localhost:5175`
- `RATE_LIMIT_PER_MINUTE=60`
- `API_BODY_LIMIT=100mb`
- `IMAGE_JOB_POLL_MS=2000`（可選，App Service worker 有工作時的最短輪詢間隔；閒置時逐步退避至 30 秒，新工作建立時會立即喚醒）
- `UPLOAD_CLEANUP_ENABLED=true`（可選，清理逾期 staging upload；預設開啟）
- `UPLOAD_CLEANUP_INTERVAL_MS=3600000`（可選，清理 worker 間隔；預設每小時）
- `UPLOAD_CLEANUP_BATCH_SIZE=100`（可選，每批上限 500；預設 100）

App Service 會提供 `PORT`，不要在程式碼或設定中硬編固定 production port。

圖片模型的連線與金鑰由管理中心登錄，後端不再讀取 `GPT_IMAGE_*`。
一般／參考圖生成與圖片轉換會建立 queued job，App Service
背景 worker 在不佔用 SWA gateway request 的情況下執行生成。生成結果會放在
`BLOB_CONTAINER_GENERATED`，前端再透過 `/api/image-jobs/{id}` polling 取得結果。

### 圖片模型目錄的受控升級

先在 Azure Foundry 確認原 GPT Image 2 與 Flare 部署存在、所在區域支援，
且各自的金鑰與配額可用。公開模型文件不保證特定 Azure 資源已啟用該部署。

1. 安全備份資料庫及現有加密主金鑰；主金鑰必須維持可解密既有資料的值。
2. 暫停一般生成流量並等待既有圖片／PPT 工作結束，避免新版本接手沒有完整模型來源的新舊混合工作。
3. push 到 `main` 時，CI 會先套用尚未執行的 `026_image_model_catalog.sql`（見第 5 節），再部署 API。
4. 部署相同版本的前後端。在受控流量下，以管理員登入圖片模型目錄登錄原 `gpt-image-2`：
   填寫其實際 Azure v1 端點與 deployment name、金鑰、三種品質 `low/medium/high`，
   預設品質 `medium`。既有政策的識別碼不變，但必須完成連線登錄才能恢復生成。
5. 再登錄 `gpt-image-2.5-flare`，填寫它的實際 deployment name 與連線。
   支援品質為 `low/medium/high/xhigh/max/auto`，預設 `medium`。
   目錄新增不會自動變更原有開放清單或預設模型。
6. 管理員可明確觸發「付費測試」；這會產生 Azure 費用且建立工作。
   另以受控方式確認參考圖編輯及要使用的品質。錯誤金鑰、缺少配額或不支援的參數
   不可透過自動改用另一模型掩蓋。
7. 原模型連線可用後再開放創作流量；需要切至 Flare 時，在管理中心「AI 模型」的功能指派中明確選擇。
   新請求依新政策執行，已提交工作不會重新選模型。
8. 移除 App Service 中已不用的 `GPT_IMAGE_*` 設定。後續新增相容 Azure Images v1
   部署只需管理中心登錄，不需重新建置或部署。

不要把 API 金鑰放進 `VITE_*`、workflow env、原始碼或匯出到日誌。
管理中心的空白更新金鑰表示保留既有值；金鑰只在後端以 `SECRET_ENCRYPTION_KEY`
加密儲存，畫面與 API 不回傳原金鑰或密文。本機根目錄 `.env.local` 不會由
`api\server.js` 自動載入，註解形式的連線筆記也不是可用的後端設定。

若初始登錄未完成，管理員仍可登入設定，但快速創作必須顯示設定缺失，
不能靠舊環境變數 fallback。此升級涉及 schema 與 async-only API 合約，
不可只回滾單一前端或 API 執行個體；需要復原時使用事先準備的協調版本與資料庫備份。

### 影片模型目錄與 fal 公開預覽

影片生成使用 Microsoft Foundry 的 fal MiniMax H3 Max 或 Kling V3 Pro 公開預覽。
這不是既有圖片模型目錄的延伸：先在 Foundry 註冊 `Fal.EnableDeploy`，部署所需模型，
再於管理中心「AI 模型」新增影片模型。端點固定使用
`https://<resource>.services.ai.azure.com/providers/falai/v1`，金鑰以 `SECRET_ENCRYPTION_KEY`
加密保存，不得放進 App Service 的 `VITE_*` 或原始碼。

`035_video_generation.sql` 與 `036_video_storyboard.sql` 由 CI 在部署 API 前套用（見第 5 節）。
`036` 會刪除預覽階段的影片任務與影片歷史紀錄（舊任務沒有分鏡），並新增使用者的不限額欄位。

接著在管理中心設定：

1. 新增 `minimax-h3-max` 或 `kling-v3-pro` 家族的部署名稱、資源金鑰、秒數與畫質上限。
2. 在影片政策開放模型，並設定每人每日額度與每分鐘送出上限；預設為 5 次／日、2 次／分。
3. 逐一開放需要使用影片創作的使用者；未開放使用者不會看到影片分頁。需要大量製作的使用者可另外開啟「不限額」，只取消每日額度，每分鐘送出上限照常套用。
4. 以「付費測試」確認部署與金鑰。Kling 較慢且部署在 US Data Zone；測試與實際生成都可能產生費用。

Fal 的資料處理不適用 Microsoft Product Terms／DPA，因此上線前必須確認組織法遵已接受資料出境。
Pixora 只會把供應商金鑰送到與模型端點完全相同的 Foundry 主機，並且只允許
`/providers/falai/v1/assets/` 成品網址；完成後 MP4 立即轉存到 `BLOB_CONTAINER_GENERATED`。

分析用的 LLM 不由環境變數設定。套用 `db/migrations/014_llm_models.sql` 後，
管理員在管理中心「AI 模型」新增文字模型（Azure OpenAI deployment 名稱、端點與 API 金鑰）並指派給各用途：
Prompt 優化、設計簡報、風格分析、檔名生成與對話創作。每個用途可另外指派
一個備援模型。金鑰以 `SECRET_ENCRYPTION_KEY` 加密後存放於資料庫。
`db/migrations/030_llm_models_drop_provider.sql` 移除了 `llm_models.provider` 欄位並要求端點必填；
CI 會在部署 API 前套用 migration，所以這類移除欄位的 migration 必須等不再讀取該欄位的程式部署後，另以一次 push 加入。

PPT Master 簡報生成（大綱、逐頁 SVG 撰寫與修復迴圈）使用「設計簡報」用途指派的模型。
這條路徑跑在背景 worker，可接受較長延遲以換取更嚴謹的 SVG 版面推理。

「對話創作」用途以 SSE 串流回覆，並透過工具呼叫決定追問、生成新圖或修改目前版本，
因此指派的 Azure OpenAI deployment 必須支援 Responses API 串流、function calling 與內建
`web_search` 工具（每輪最多搜尋 2 次，搜尋過程與來源會即時顯示並保存在回覆上）。要畫出搜尋到的角色、品牌或圖式時，
模型可指定一個本輪搜尋來源，App Service 會經 SSRF 過濾（拒絕私有與保留 IP）抓取該網頁的 Open Graph 代表圖，
限時 8 秒，存成使用者的圖片上傳並作為參考圖，因此 App Service 需能連出公開網際網路。單輪回覆有 40 秒期限
（低於 SWA linked backend 的 45 秒請求上限），圖片入列後串流即結束，圖片進度改由既有 job 輪詢。
部署後務必經由 `https://<swa-domain>` 實測：首段文字是否逐字出現（未被代理緩衝）、
停止回覆與重新整理後狀態是否一致。

影片分鏡的 AI 動作（草擬、修改、腳本匯入）同樣可能超過 45 秒，因此改由 `video_storyboard_jobs`
背景 worker 執行，前端輪詢 `/api/video-storyboard/jobs/{id}`；只有分鏡檢查（inspect）同步回應。

任何用途尚未指派前，對應 API 會回傳 HTTP 503 與 `llm_not_configured`，
簡報 job 則會直接標記為失敗，不會重試。

## 3. 連結 Static Web App

在 Static Web App 的 **APIs** 設定中，將 API App Service 設為 linked backend。連結後：

```text
https://<swa-domain>/api/health
  -> https://<app-service-domain>/api/health
```

前端維持：

```dotenv
VITE_API_BASE_URL=/api
```

因此不需要把 App Service hostname 編譯進 Vite，也不需要為每個前端環境維護不同 API URL。BFF 會透過同源 HttpOnly session cookie 驗證請求，前端不再傳送 Provider Token。

## 4. GitHub Actions

現有 workflow 會：

1. push 到 `main` 時先執行「Migrate Database」job 套用尚未執行的 migration；失敗時不會部署 API 與前端。
2. Build 前端並部署 `dist/` 到 SWA。
3. 將 `api/` 原始檔、`package.json` 與 `package-lock.json` 部署到 App Service。
4. App Service 的 `SCM_DO_BUILD_DURING_DEPLOYMENT=true` 由 Oryx 使用 Node 22 安裝 production dependencies。
5. push 到 `main` 時，以 `Azure/webapps-deploy@v3` 將 API 部署到 App Service；文件-only push 不會觸發部署。
6. Pull Request 只部署 SWA preview，不會覆蓋正式 API，也不會執行 migration。

Repository secrets：

- `AZURE_API_APP_SERVICE_NAME`
- `AZURE_API_APP_SERVICE_PUBLISH_PROFILE`
- `DATABASE_URL`（與 App Service 相同的正式資料庫連線字串）

workflow 不再使用 `api_location: "api"`；API 由獨立 App Service deployment step 提供。
不要將本機 `node_modules` 放入 deployment package，避免 OneDeploy 在重新建置依賴時留下不完整的壓縮檔。

## 5. 資料庫 migration

push 到 `main` 時，workflow 的「Migrate Database」job 以 `DATABASE_URL` secret 執行 `npm --prefix api run migrate`，
成功後才部署 API 與前端。`api/scripts/migrate.cjs` 以 `schema_migrations` 資料表記錄已套用的檔案，
只依檔名順序執行尚未記錄的 migration，並以 advisory lock 避免同時執行。

- migration 在新版 API 上線前套用，所以必須與目前線上的 API 相容：新增資料表、欄位或放寬限制可以直接加入；
  移除或改名欄位要等不再使用它的程式部署後，再以另一次 push 加入。
- 已記錄的檔案不會重跑；修正已套用的 migration 要新增下一號檔案，不要改舊檔。
- GitHub runner 透過 PostgreSQL 防火牆的「允許 Azure 服務」規則連線；移除該規則會讓 job 連線失敗。

對已有資料表但沒有 `schema_migrations` 紀錄的資料庫，腳本會拒絕執行。先以最後一支已套用的檔案基準化一次：

```powershell
$env:DATABASE_URL = "<postgresql-connection-string>"
$env:DATABASE_SSL = "true"
node api/scripts/migrate.cjs --baseline 047_audio_uploads.sql
```

對話創作需要 `028_image_chats.sql`；套用後於管理中心指派「對話創作」用途的模型。

若暫時 rollback 回 Azure Functions，`FUNCTIONS_WORKER_RUNTIME` 會讓 GPT Image 2
回到原本的同步 handler 路徑；非同步 worker 只在 App Service `npm start` 中啟動。

上傳 staging 的應用程式清理與 Azure lifecycle policy 的安全套用順序、drain gate、
rollback 與查核命令，請依照 [upload-lifecycle-operations.md](upload-lifecycle-operations.md)。

## 6. 驗證與 rollback

先直接測試 App Service：

```text
https://<app-service-domain>/api/health
```

再測試 SWA proxy：

```text
https://<swa-domain>/api/health
```

Scalar API 文件：

```text
https://<swa-domain>/api/docs/
```

接著驗證 Entra/Google 登入、頁面重整、App Service restart 後 session、圖片生成、文件分析、風格、歷史、範本、LINE 與管理 API。若切換失敗，可先 unlink App Service，再暫時恢復 workflow 的 `api_location: "api"`，因為既有 handlers、`function.json` 與 `host.json` 仍保留。

## 7. 常見問題

- **API 404**：確認 App Service Startup command 為 `npm start`、deployment package 包含 `server.js`，且 SWA 已連結正確 App Service。
- **JSON body 413**：一般文件會先上傳 Blob，App Service 透過 AnyDoc 解析，不應以提高 `API_BODY_LIMIT` 傳送大型 base64。base64 只保留給前端極小檔案的上傳失敗備援。
- **AnyDoc native binding 載入失敗**：確認部署使用 Node.js 20+ 的 Linux x64／arm64 App Service，且以 `npm ci --prefix api` 安裝 optional native package；不要使用 `--omit=optional`。
- **API 401**：確認 session cookie 未被瀏覽器封鎖，並檢查 `AZURE_TENANT_ID`、`AZURE_CLIENT_ID`、`AZURE_CLIENT_SECRET`、`ENTRA_REDIRECT_URI`、`AUTH_SESSION_SECRET`、`DATABASE_URL`。
- **資料庫連線失敗**：確認 PostgreSQL firewall/private networking 允許 App Service outbound access。
- **GPT Image 2 仍顯示 Backend call failure**：確認 migration 已執行、App Service log 有 `image-jobs` worker、以及 `generated` Blob container 可寫入。
- **CORS 錯誤**：同源 SWA proxy 不應需要額外 CORS；若直接測試 App Service，將 SWA 網域與本機網域加入 `CORS_ALLOW_ORIGIN`，並保留 credentials。
