---------------------------- MODULE ImageJob ----------------------------
(* 對應 api/_shared/imageJobs.js 的單一圖片工作狀態機。
   一個 worker 的「領取」是一個不可分割步驟（claimNextImageJob 的單一 UPDATE），
   mark* 各是一個不可分割的條件式 UPDATE。*)
EXTENDS Naturals, FiniteSets

CONSTANTS
    MAX_ATTEMPTS,   \* imageJobs.js MAX_ATTEMPTS
    GUARD_ATTEMPT   \* TRUE = 真實程式（WHERE ... AND attempts = $n）；FALSE = 刻意破壞的變體

VARIABLES
    status,         \* queued | processing | succeeded | failed
    attempts,       \* jobs.attempts
    expired,        \* locked_at 已超過 LOCK_TIMEOUT_MINUTES
    inflight,       \* 仍在執行的 worker，以其領取到的 attempts 值識別
    resultAttempt   \* result_blob_name 對應的 attempt（0 = 尚無結果）

vars == <<status, attempts, expired, inflight, resultAttempt>>

Init ==
    /\ status = "queued"
    /\ attempts = 0
    /\ expired = FALSE
    /\ inflight = {}
    /\ resultAttempt = 0

\* claimNextImageJob：queued，或 processing 且鎖逾時且 attempts < MAX
Claim ==
    /\ \/ status = "queued"
       \/ status = "processing" /\ expired /\ attempts < MAX_ATTEMPTS
    /\ status' = "processing"
    /\ attempts' = attempts + 1
    /\ expired' = FALSE
    /\ inflight' = inflight \union {attempts + 1}
    /\ UNCHANGED resultAttempt

\* 鎖逾時（時間流逝）
Expire ==
    /\ status = "processing"
    /\ ~expired
    /\ expired' = TRUE
    /\ UNCHANGED <<status, attempts, inflight, resultAttempt>>

\* failTimedOutImageJobs（worker sweep）的 UPDATE：逾時且已用完次數 -> failed
TimeoutFail ==
    /\ status = "processing"
    /\ expired
    /\ attempts >= MAX_ATTEMPTS
    /\ status' = "failed"
    /\ UNCHANGED <<attempts, expired, inflight, resultAttempt>>

Matches(a) == status = "processing" /\ (GUARD_ATTEMPT => attempts = a)

\* markImageJobSucceeded(a)
Succeed(a) ==
    /\ a \in inflight
    /\ inflight' = inflight \ {a}
    /\ IF Matches(a)
         THEN /\ status' = "succeeded"
              /\ resultAttempt' = a
         ELSE UNCHANGED <<status, resultAttempt>>
    /\ UNCHANGED <<attempts, expired>>

\* markImageJobFailure(a)，transient 為錯誤是否可重試
Fail(a, transient) ==
    /\ a \in inflight
    /\ inflight' = inflight \ {a}
    /\ IF Matches(a)
         THEN IF transient /\ a < MAX_ATTEMPTS
                THEN status' = "queued"
                ELSE status' = "failed"
         ELSE UNCHANGED status
    /\ UNCHANGED <<attempts, expired, resultAttempt>>

Next ==
    \/ Claim
    \/ Expire
    \/ TimeoutFail
    \/ \E a \in 1..MAX_ATTEMPTS : Succeed(a) \/ Fail(a, TRUE) \/ Fail(a, FALSE)

Spec == Init /\ [][Next]_vars

(* 性質 *)
TypeOK == status \in {"queued", "processing", "succeeded", "failed"}

\* 嘗試次數不超過上限
AttemptsBounded == attempts <= MAX_ATTEMPTS

\* 終態不再改變：成功的圖不會被改成失敗或重新排隊
TerminalFinal ==
    [][(status \in {"succeeded", "failed"}) => status' = status]_vars

\* 成功時，結果圖必須來自最後一次領取（過期 worker 不得覆蓋勝出者）
SucceededFromLatest == status = "succeeded" => resultAttempt = attempts

\* 結果一旦寫入就不被改寫
ResultStable ==
    [][resultAttempt # 0 => resultAttempt' = resultAttempt]_vars
=======================================================================
