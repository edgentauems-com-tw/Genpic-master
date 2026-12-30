---
name: verify-pixora
description: 以真實瀏覽器驅動 Pixora（Genpic）前端創作頁，截圖證明 UI 改動有效。修改 src/ 的版面、元件、互動後，或需要實機證據時使用。
---

# 驗證 Pixora 前端

Pixora 是 React + Vite 網頁。後端（`api/server.js`）需要 PostgreSQL 與 Azure 憑證，本機驗證不啟動它，改用 `VITE_AUTH_BYPASS` 略過登入。

## Launch

以非同步 shell 啟動（保留 shell id 以便停止）：

```powershell
Set-Location D:\Dev\genpic_master
$env:VITE_AUTH_BYPASS = "true"
corepack pnpm exec vite --port 5199 --strictPort
```

Vite 只綁 `[::1]`，所以一律用 `localhost`，不要用 `127.0.0.1`。就緒條件：`curl.exe -s -o NUL -w "%{http_code}" http://localhost:5199/` 回 200。

## Doctor

```powershell
curl.exe -s -o NUL -w "%{http_code}" http://localhost:5199/
netstat -ano | Select-String "LISTENING" | Select-String ":5199 "
```

5199 必須由你啟動的 process 持有；被別人佔用就換埠，不要殺它。`Get-NetTCPConnection` 在此環境會失敗，用 netstat。

## Drive

用 `playwright-core` 搭配系統 Edge（不下載瀏覽器）：

```powershell
$tmp = Join-Path $env:TEMP "pixora-verify"
New-Item -ItemType Directory -Force $tmp | Out-Null
npm install --prefix $tmp playwright-core --silent
$env:NODE_PATH = "$tmp\node_modules"
node .claude\skills\verify-pixora\scripts\verify-create.mjs http://localhost:5199 "$tmp\evidence"
```

腳本在 1440 與 390 寬度開啟創作頁、輸入提示詞、截圖並檢查橫向溢出，退出碼非 0 代表失敗。功能清單見 `features/`，定位優先用 ARIA role 與 label。

## Evidence

- 截圖與 JSON 在 `$env:TEMP\pixora-verify\evidence`，Cleanup 不會刪。
- 走真實使用者路徑，同時截動作前與動作後。
- 無後端時 `/api/me` 回 500，頁面的「Request failed: 500」橫幅是預期的。本機只能證明 UI 狀態，不能證明生成管線；管線看 `api/_shared/__tests__`。

## Cleanup

用 Doctor 的 netstat 取得 LISTENING 的 PID，再 `Stop-Process -Id <PID>`（或 stop_powershell 該 shell id），之後再跑一次 netstat 確認 5199 已釋放。只停自己啟動的 process，不依名稱殺。保留 evidence 目錄。

## 搭配

只改單一元件時先跑 `corepack pnpm exec vitest run <test-file>`，再做實機證明；推送前須 `corepack pnpm build`。
