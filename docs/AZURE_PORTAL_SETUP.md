# Azure Portal 設置流程

> 版本 v1.0 | 最後更新：2026-02-10

本文件說明如何用 **Portal 全流程** 建立 GenPic Master 的 Azure 基礎設施。

---

## 0. 登入 Azure Portal
- https://portal.azure.com
- 確認右上角訂閱與目錄正確

---

## 1. 建立 Resource Group
1. 進入 **Resource groups** → **Create**
2. **Subscription**：選你的訂閱
3. **Resource group**：`genpic-rg`
4. **Region**：建議 `East Asia`
5. **Review + Create** → **Create`

---

## 2. Entra ID App Registration（BFF）
1. 進入 **Microsoft Entra ID** → **App registrations** → 既有 Pixora App Registration
2. **Name**：`genpic-web`
3. **Supported account types**：Single tenant
4. **Redirect URI**：選 **Web**
   - `http://localhost:3000/api/auth/entra/callback`
   - `https://<your-swa-domain>/api/auth/entra/callback`
5. 在 **Certificates & secrets** 建立 client secret，僅放在 App Service

記下：
- **Tenant ID**
- **Client ID**

---

## 3. Azure Static Web Apps（前端）
1. 進入 **Static Web Apps** → **Create**
2. **Resource group**：`genpic-rg`
3. **Name**：`genpic-swa`
4. **Plan type**：Free / Standard
5. **Deployment details**：先選 **Other**（之後再接 GitHub）
6. **Review + Create** → **Create**

---

## 4. Azure App Service（API）
1. 進入 **App Services** → **Create** → **Web App**
2. **Resource group**：`genpic-rg`
3. **Name**：`genpic-api`
4. **Publish**：Code
5. **Runtime stack**：Node.js
6. **Version**：22 LTS
7. **Operating System**：Linux
8. **Region**：East Asia
9. 選擇現有或新建 App Service Plan
10. **Review + Create** → **Create**

---

## 5. Key Vault（存放後端機密）
1. 進入 **Key vaults** → **Create**
2. **Resource group**：`genpic-rg`
3. **Name**：`genpic-kv`
4. **Region**：East Asia
5. **Review + Create** → **Create**

新增 Secret：
- 進入 `genpic-kv` → **Secrets** → **Generate/Import**
- 依第 9 節需要的機密逐一新增，例如 **Name**：`SECRET-ENCRYPTION-KEY`、`AZURE-STORAGE-KEY`
- **Create**

---

## 6. Application Insights（監控）
1. 進入 **Application Insights** → **Create**
2. **Resource group**：`genpic-rg`
3. **Name**：`genpic-ai`
4. **Region**：East Asia
5. **Resource mode**：Workspace-based
6. **Review + Create** → **Create**

---

## 7. Azure Storage（Blob）
1. 進入 **Storage accounts** → **Create**
2. **Resource group**：`genpic-rg`
3. **Storage account name**：`genpicstorage001`（需全域唯一）
4. **Region**：East Asia
5. **Performance**：Standard
6. **Redundancy**：LRS
7. **Review + Create** → **Create**

建立容器：
- 進入 Storage → **Data storage > Containers**
- 建立：
  - `uploads`
  - `generated`
  - `thumbnails`

---

## 8. PostgreSQL（Flexible Server）
1. 進入 **Azure Database for PostgreSQL** → **Create**
2. 選 **Flexible server**
3. **Resource group**：`genpic-rg`
4. **Server name**：`genpic-pg`
5. **Region**：East Asia
6. **Workload type**：Development
7. **Compute + Storage**：B1ms
8. **Admin username/password**：自行設定
9. **Review + Create** → **Create**

啟用 `pgvector`：
- 進入 PostgreSQL → **Connect** → 取得連線字串
- 用 psql 執行：
  ```sql
  CREATE EXTENSION IF NOT EXISTS vector;
  ```

---

## 9. App Service 設定環境變數（App Settings）
1. 進入 `genpic-api` → **Configuration** → **Application settings**
2. 新增：
   - `AZURE_TENANT_ID` = Tenant ID
   - `AZURE_CLIENT_ID` = Client ID
   - `AZURE_CLIENT_SECRET` = Existing App Registration secret value
   - `ENTRA_REDIRECT_URI` = `https://<your-swa-domain>/api/auth/entra/callback`
   - `AUTH_SESSION_SECRET` = Random secret with at least 32 bytes
   - `GOOGLE_CLIENT_ID` = Google OAuth client ID
   - `DATABASE_URL` = PostgreSQL connection string
   - `DATABASE_SSL` = `true`
   - `AZURE_STORAGE_ACCOUNT` = Storage account name
   - `AZURE_STORAGE_KEY` = Key Vault Secret Reference
   - `BLOB_CONTAINER_DEFAULT` = `uploads`
   - `AZURE_EMBEDDING_ENDPOINT` = Azure AI Foundry 模型推論路徑（`https://<resource>.services.ai.azure.com/models`），或部署頁複製的完整 Target URI；只填資源根網域會回 404
   - `AZURE_EMBEDDING_API_KEY` = Key Vault Secret Reference
     - Key Vault Secret 頁面複製 **Secret Identifier**
     - 格式：`@Microsoft.KeyVault(SecretUri=<SecretIdentifier>)`
   - `EMBEDDING_MODEL` = `embed-v-4-0`
   - `BLOB_CONTAINER_GENERATED` = `generated`
   - `IMAGE_JOB_POLL_MS` = `2000`（可選，worker 最短輪詢間隔；閒置時退避至 30 秒）
   - `SECRET_ENCRYPTION_KEY` = Key Vault Secret Reference（64 字元 hex，代表 32 bytes；加密圖片／分析模型 API 金鑰與 LINE token）
   - `ADMIN_EMAILS` = Comma-separated admin email list
   - `AUTH_DISABLED` = `false`
   - `CORS_ALLOW_ORIGIN` = `https://<your-swa-domain>`
   - `RATE_LIMIT_PER_MINUTE` = `60`
   - `API_BODY_LIMIT` = `100mb`
   - `SCM_DO_BUILD_DURING_DEPLOYMENT` = `true`
3. **Save**

在同一個 App Service 的 **Authentication** 頁面停用 **App Service Authentication / Easy Auth**（平台 Authentication 必須允許匿名進入）。Pixora BFF 會自行處理 Entra authorization code、Google credential、HttpOnly session cookie 與 CSRF；若平台設定為 `RedirectToLoginPage`，會在 BFF route 前先攔截請求。

全新資料庫才依序執行全部 migration；既有環境只執行尚未套用的指定檔案。
升級至圖片模型目錄時，使用安全注入的 `DATABASE_URL` 執行：

```powershell
node api\scripts\migrate.cjs 026_image_model_catalog.sql
```

不要在已設定多模型政策的資料庫重跑全部 migration：
`025_gpt_image_only.sql` 會把政策改回單一 GPT Image 2。migration runner 不記錄套用歷史，
所以本次 migration 也只應執行一次。

在 Azure Foundry 部署圖片模型後，將資源的 HTTPS 端點、部署名稱與 API 金鑰
登錄至管理中心的圖片模型目錄，不再設定 `GPT_IMAGE_*`。端點可以使用資源根網址、
`/openai/v1` base 或 `/openai/v1/images/generations` 完整路徑，不接受舊版
`/openai/deployments/...` 路徑或 query 形式的金鑰。

先登錄既有 `gpt-image-2` 連線以維持原政策可用，再登錄 `gpt-image-2.5-flare`。
Flare 支援品質選擇為 `low`、`medium`、`high`、`xhigh`、`max`、`auto`，
原 GPT Image 2 選擇 `low`、`medium`、`high`；預設品質使用 `medium`。
Azure 的實際部署名稱不一定等於模型識別碼，應填入 Foundry 顯示的 deployment name。
新登錄項目不自動加入政策或取代預設，需由管理員明確啟用、切換。

圖片生成、參考圖生成及圖片轉換全部由 App Service 背景 worker 處理。
付費連線測試須由管理員明確觸發；此測試只確認低品質生成，編輯與其他品質需另作
受控確認。資料庫登錄、完整切換順序與金鑰注意事項見
[部署指南](DEPLOYMENT_GUIDE_AZURE.md#圖片模型目錄的受控升級)。

---

## 10. 連結 Static Web App 與 App Service
1. 進入現有 Static Web App → **APIs** → **Link**
2. 選擇 `genpic-api` App Service
3. 儲存設定，讓 Static Web App 的 `/api/*` 代理到 App Service 相同路徑
4. App Service 若啟用平台 CORS，加入：
   - `https://<your-swa-domain>`
   - `http://localhost:5173`
5. 正式環境不要將 `CORS_ALLOW_ORIGIN` 設為 `*`

---

## 11. 前端 .env 設定
```dotenv
VITE_API_BASE_URL=/api
VITE_GOOGLE_CLIENT_ID=<public-google-client-id>
VITE_AUTH_BYPASS=false
```

---

## 12. 最小驗證
- App Service `https://<your-app-service>.azurewebsites.net/api/health` 回 `200 {"status":"ok"}`
- Static Web App `https://<your-swa-domain>/api/health` 回 `200 {"status":"ok"}`
- Entra BFF 登入 callback 可建立 session cookie
- Google credential exchange 可建立 session cookie
- API 呼叫不回 401，且 App Service 重啟後 session 仍有效
- Blob 容器存在
- PostgreSQL 可連線
