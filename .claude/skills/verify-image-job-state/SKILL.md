---
name: verify-image-job-state
description: 用 TLA+ 模型檢查圖片工作（image_generation_jobs）的狀態機：重試、鎖逾時重領、過期 worker 不得覆蓋勝出者。修改 api/_shared/imageJobs.js 的 claim 或 mark* 邏輯、MAX_ATTEMPTS 或狀態轉換前後使用。
---

# 驗證圖片工作狀態機

## 驗證什麼

- **性質（一句話）**：一個圖片工作最多被領取 `MAX_ATTEMPTS` 次，進入 `succeeded` 或 `failed` 後不再改變，且成功時的圖一定來自最後一次領取。
- **傷害**：違反時使用者可能看到成功的圖被換掉或被標成失敗，或過期 worker 用舊結果蓋掉新結果。
- **涵蓋範圍**：單一工作、一個以上的 worker 同時在跑（鎖逾時後被重領）、可重試與不可重試的錯誤。三次嘗試以內窮舉所有順序。
- **不涵蓋**：多個工作之間的排序與 `FOR UPDATE SKIP LOCKED`（模型假設領取是不可分割的）、`available_at` 的延遲、Blob 上傳本身、歷史紀錄與對話回合（`settleImageChatTurns`）、PostgreSQL 的隔離層級。通過代表模型在上述界限內成立，不代表整個系統無誤。

## 模型與程式的對應

| 模型 | 程式（`api/_shared/imageJobs.js`） |
|---|---|
| `Claim` | `claimNextImageJob` 的 `WITH candidate ... UPDATE`（queued，或 processing 且鎖逾時且 `attempts < MAX_ATTEMPTS`） |
| `TimeoutFail` | worker 定期 sweep 的 `failTimedOutImageJobs`（`UPDATE ... worker_timeout`）（`attempts >= MAX_ATTEMPTS`） |
| `Succeed(a)` | `markImageJobSucceeded`，`WHERE status = 'processing' AND attempts = $4` |
| `Fail(a, transient)` | `markImageJobFailure`，重試條件 `transient && attempts < MAX_ATTEMPTS` |
| `Expire` | `LOCK_TIMEOUT_MINUTES` 時間流逝 |
| `resultAttempt` | `result_blob_name = jobs/<id>/<attempts>.png`（`processImageJob` 內以 `job.attempts` 命名） |
| `GUARD_ATTEMPT` | 各 `mark*` 的 `AND attempts = $n` 條件 |

同步 commit：`4ed90f7`（確認模型描述的是此 commit 的 imageJobs.js）。

## 執行

```powershell
pwsh .claude\skills\verify-image-job-state\check.ps1          # 應通過（exit 0）
pwsh .claude\skills\verify-image-job-state\check.ps1 -Broken  # 應失敗（exit 12）
```

第一次執行會下載 `tla2tools.jar` v1.8.0 到 `$env:TEMP\tla`，需要 Java 17+。約 1 秒。

`-Broken` 把 `GUARD_ATTEMPT` 設為 FALSE，模擬移除 `AND attempts = $n`，必須違反 `SucceededFromLatest`。如果它也通過，模型已失去檢出能力，先修模型。

## 判讀結果

用 `/statechart` 技能讀 TLC 的輸出（它會把違反的不變量呈現為最短路徑）。反例要用程式的語言轉述，例如：

1. worker A 領取（attempts = 1）。
2. 鎖逾時，worker B 重領（attempts = 2）。
3. A 晚到，因為沒有 `attempts` 守衛而把工作標為 `succeeded`，結果圖卻是第 1 次的。

分辨真 bug 與建模錯誤：先打開上表對應的程式行。如果程式的 SQL 已有守衛而模型沒有，是模型錯；如果程式真的缺守衛，是 bug，回報而不是放寬性質。

## 變更程式時

1. 改了上表任何一列對應的程式，就重跑 `check.ps1`。
2. 意圖性改變狀態轉換（例如新增狀態、調整重試規則）時，同步更新 `ImageJob.tla`，保留 `-Broken` 仍會失敗。
3. 確認模型描述的是新 commit 後，才把「同步 commit」改成新的 hash。
