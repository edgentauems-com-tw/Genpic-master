---
repository: "edgentauems-com-tw/Genpic-master"
default_branch: "main"
html_url: "https://github.com/edgentauems-com-tw/Genpic-master"
generated_at: "2026-12-24T01:54:28.733Z"
generated_by: "tony.lin@edgentauems.com.tw"
period_start: "2026-12-17T01:54:28.733Z"
period_end: "2026-12-24T01:54:28.733Z"
severity_threshold: "high"
open_total: 174
counts:
  critical: 5
  high: 65
  medium: 82
  low: 22
  unknown: 0
schema_version: 1
---
# SBOM 未修補弱點清單：edgentauems-com-tw/Genpic-master

> **機密：僅限公司核准之 AI 服務使用，請勿上傳至未核准的外部服務或轉寄。**

## 給 AI 的使用說明

本檔列出 `edgentauems-com-tw/Genpic-master` 目前所有尚未修補的相依套件弱點（含排程修補與已接受風險），資料來自 Sentinel-X SBOM 同步（GitHub Dependabot／OSV）。

- `severity`：critical > high > medium > low > unknown；`cvss_score` 為 CVSS 基本分數。
- `installed_version` 為目前使用的版本，`fixed_version` 為已修補此弱點的最低版本（`-` 表示尚無修補版本）。
- 同一套件版本有多個弱點時，各弱點的 `fixed_version` 可能不同；請以「套件升級建議彙整」的建議升級版本（各弱點修補版本中的最高者）為準，才能一次解決全部弱點。
- `relationship`：direct 為專案直接相依，transitive 為間接相依（通常需升級上層套件）。
- `tracking_status`：open 待處理、scheduled 已排程、risk_accepted 已接受風險；`overdue` 表示已超過修補期限。
- `flags`：new 為近 7 天新增，reopened 為曾標記已修補但再次偵測到。

建議提問方式：

1. 請依風險與修補成本排序，建議本週優先處理的項目。
2. 請列出需升級的套件與目標版本，並指出可能的破壞性變更。
3. 對於 transitive 相依，請說明應升級哪個直接相依套件。

## 摘要

| 項目 | 數量 |
| --- | ---: |
| critical | 5 |
| high | 65 |
| medium | 82 |
| low | 22 |
| unknown | 0 |
| 未修補總數 | 174 |
| 本週新增 | 174 |
| 本週重開 | 0 |
| 已逾期 | 0 |
| 可直接修補（有 fixed_version） | 173 |

## 套件升級建議彙整

| ecosystem | package | installed_version | 弱點數 | 最高嚴重度 | 建議升級版本 |
| --- | --- | --- | ---: | --- | --- |
| npm | vite | 7.3.2 | 8 | critical | 7.3.8 |
| npm | cross-spawn | 7.0.6 | 6 | critical | 7.1.1 |
| npm | proxy-addr | 2.0.7 | 2 | critical | 2.0.8 |
| npm | axios | 1.15.2 | 30 | high | 1.22.0 |
| npm | undici | 7.25.0 | 22 | high | 7.30.1 |
| npm | dompurify | 3.4.1 | 15 | high | 3.5.0 |
| npm | react-router | 7.14.2 | 13 | high | 7.18.5 |
| npm | brace-expansion | 5.0.9 | 9 | high | 5.0.12 |
| npm | minimatch | 10.2.6 | 7 | high | 11.0.8 |
| npm | fast-uri | 3.1.6 | 6 | high | 3.1.9 |
| npm | @modelcontextprotocol/sdk | 1.30.0 | 4 | high | 1.32.0 |
| npm | image-size | 1.2.1 | 4 | high | 2.0.3 |
| npm | js-yaml | 4.1.1 | 4 | high | 4.3.2 |
| npm | follow-redirects | 1.16.0 | 3 | high | 1.16.2 |
| npm | systeminformation | 5.33.3 | 3 | high | 5.33.16 |
| npm | postcss | 8.5.12 | 2 | high | 8.5.23 |
| npm | body-parser | 2.3.0 | 1 | high | 2.4.0 |
| npm | browserslist | 4.28.2 | 1 | high | 4.28.7 |
| npm | form-data | 4.0.5 | 1 | high | 4.0.6 |
| npm | nanoid | 6.0.2 | 1 | high | 3.3.12 |
| npm | parse5 | 8.0.1 | 1 | high | 8.1.1 |
| npm | source-map-js | 1.2.1 | 1 | high | 1.2.2 |
| npm | zod | 3.25.76 | 1 | high | 4.6.6 |
| npm | hono | 4.13.5 | 8 | medium | 4.13.26 |
| npm | qs | 6.15.3 | 4 | medium | 6.16.1 |
| npm | ip-address | 10.5.0 | 3 | medium | 10.7.1 |
| npm | @hono/node-server | 2.1.1 | 2 | medium | 2.1.6 |
| npm | @vitest/mocker | 4.1.5 | 2 | medium | 4.1.12 |
| npm | postcss-selector-parser | 7.1.5 | 2 | medium | 7.1.8 |
| npm | @line/liff | 2.28.0 | 1 | medium | 2.31.1 |
| npm | baseline-browser-mapping | 2.10.24 | 1 | medium | 2.11.0 |
| npm | fflate | 0.8.3 | 1 | medium | 0.8.3 |
| npm | glob | 10.5.0 | 1 | medium | 13.0.7 |
| npm | uuid | 11.1.1 | 1 | medium | 11.1.1 |
| npm | vitest | 4.1.5 | 1 | medium | 4.1.11 |
| npm | @babel/core | 7.29.0 | 1 | low | 7.29.6 |
| npm | esbuild | 0.27.7 | 1 | low | 0.28.1 |

## 弱點明細

### 1. CVE-2026-137199 — cross-spawn

- advisory_id: GHSA-ghv9-86vm-4v8m
- cve_id: CVE-2026-137199
- severity: critical
- cvss_score: 9.2
- ecosystem: npm
- package: cross-spawn
- installed_version: 7.0.6
- fixed_version: 7.1.0
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/22
- summary: cross-spawn: Command injection on Windows when spawning batch files

### 2. CVE-2026-137199 — cross-spawn

- advisory_id: GHSA-ghv9-86vm-4v8m
- cve_id: CVE-2026-137199
- severity: critical
- cvss_score: 9.2
- ecosystem: npm
- package: cross-spawn
- installed_version: 7.0.6
- fixed_version: 7.1.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/187
- summary: cross-spawn: Command injection on Windows when spawning batch files

### 3. CVE-2026-90711 — proxy-addr

- advisory_id: GHSA-jqcg-44mw-7w3h
- cve_id: CVE-2026-90711
- severity: critical
- cvss_score: 9.1
- ecosystem: npm
- package: proxy-addr
- installed_version: 2.0.7
- fixed_version: 2.0.8
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/16
- summary: proxy-addr vulnerable to IP spoofing via IPv4-mapped IPv6 trust subnet

### 4. CVE-2026-90711 — proxy-addr

- advisory_id: GHSA-jqcg-44mw-7w3h
- cve_id: CVE-2026-90711
- severity: critical
- cvss_score: 9.1
- ecosystem: npm
- package: proxy-addr
- installed_version: 2.0.7
- fixed_version: 2.0.8
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/134
- summary: proxy-addr vulnerable to IP spoofing via IPv4-mapped IPv6 trust subnet

### 5. CVE-2026-140097 — vite

- advisory_id: GHSA-p4f5-76q4-ffq7
- cve_id: CVE-2026-140097
- severity: critical
- cvss_score: 9.1
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.8
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/198
- summary: Vite: Network-exposed development server permits remote code execution

### 6. CVE-2026-44494 — axios

- advisory_id: GHSA-35jp-ww65-95wh
- cve_id: CVE-2026-44494
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/28
- summary: axios Vulnerable to Full Man-in-the-Middle via Prototype Pollution Gadget in \`config.proxy\`

### 7. CVE-2026-12143 — form-data

- advisory_id: GHSA-hmw2-7cc7-3qxx
- cve_id: CVE-2026-12143
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: form-data
- installed_version: 4.0.5
- fixed_version: 4.0.6
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/38
- summary: form-data: CRLF injection in form-data via unescaped multipart field names and filenames

### 8. CVE-2025-71329 — image-size

- advisory_id: GHSA-5p2g-fcmc-qvqq
- cve_id: CVE-2025-71329
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: image-size
- installed_version: 1.2.1
- fixed_version: 2.0.3
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/12
- summary: image-size: JXL and HEIF parsers allow denial of service through infinite loops

### 9. CVE-2025-71329 — image-size

- advisory_id: GHSA-5p2g-fcmc-qvqq
- cve_id: CVE-2025-71329
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: image-size
- installed_version: 1.2.1
- fixed_version: 2.0.3
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/99
- summary: image-size: JXL and HEIF parsers allow denial of service through infinite loops

### 10. CVE-2025-71330 — image-size

- advisory_id: GHSA-w3rx-r6r6-pgpr
- cve_id: CVE-2025-71330
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: image-size
- installed_version: 1.2.1
- fixed_version: 2.0.3
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/11
- summary: image-size: ICNS parser allows denial of service through an infinite loop

### 11. CVE-2025-71330 — image-size

- advisory_id: GHSA-w3rx-r6r6-pgpr
- cve_id: CVE-2025-71330
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: image-size
- installed_version: 1.2.1
- fixed_version: 2.0.3
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/98
- summary: image-size: ICNS parser allows denial of service through an infinite loop

### 12. CVE-2026-26996 — minimatch

- advisory_id: GHSA-3ppc-4f35-3m26
- cve_id: CVE-2026-26996
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: minimatch
- installed_version: 10.2.6
- fixed_version: 9.0.6
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/1
- summary: minimatch has a ReDoS via repeated wildcards with non-matching literal in pattern

### 13. CVE-2026-133245 — parse5

- advisory_id: GHSA-wp8c-jm64-5g84
- cve_id: CVE-2026-133245
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: parse5
- installed_version: 8.0.1
- fixed_version: 8.1.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/199
- summary: parse5: denial of service through incorrect low-surrogate pairing

### 14. CVE-2026-55685 — react-router

- advisory_id: GHSA-chx6-hx7r-mcp5
- cve_id: CVE-2026-55685
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/73
- summary: React Router: Unauthenticated Denial of Service via Inefficient Route Matching

### 15. CVE-2026-139998 — react-router

- advisory_id: GHSA-x8j4-g9rr-8j87
- cve_id: CVE-2026-139998
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.3
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/191
- summary: React Router: Polynomial-time ReDoS in matchPath and matchRoutes trailing-slash handling

### 16. CVE-2026-93749 — source-map-js

- advisory_id: GHSA-68fv-2mgg-jv7q
- cve_id: CVE-2026-93749
- severity: high
- cvss_score: 8.7
- ecosystem: npm
- package: source-map-js
- installed_version: 1.2.1
- fixed_version: 1.2.2
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/135
- summary: source-map-js allows event-loop denial of service through indexed source-map section offsets

### 17. CVE-2026-44492 — axios

- advisory_id: GHSA-pjwm-pj3p-43mv
- cve_id: CVE-2026-44492
- severity: high
- cvss_score: 8.6
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/56
- summary: axios's shouldBypassProxy does not recognize IPv4-mapped IPv6 addresses, allowing NO\_PROXY bypass \(incomplete fix for CVE-2025-62718\)

### 18. CVE-2026-111767 — @modelcontextprotocol/sdk

- advisory_id: GHSA-22jm-h49p-29qw
- cve_id: CVE-2026-111767
- severity: high
- cvss_score: 8.6
- ecosystem: npm
- package: @modelcontextprotocol/sdk
- installed_version: 1.30.0
- fixed_version: 1.32.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/142
- summary: MCP TypeScript SDK: Experimental tasks were not tied to the session that created them

### 19. CVE-2026-67320 — axios

- advisory_id: GHSA-gcfj-64vw-6mp9
- cve_id: CVE-2026-67320
- severity: high
- cvss_score: 8.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/68
- summary: Axios Node HTTP adapter can use an inherited proxy after interceptor config cloning

### 20. CVE-2026-101909 — axios

- advisory_id: GHSA-x97p-jq2g-jp4f
- cve_id: CVE-2026-101909
- severity: high
- cvss_score: 8.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/125
- summary: Axios: Prototype Pollution Gadget in axios toFormData Options

### 21. CVE-2026-137198 — cross-spawn

- advisory_id: GHSA-m6qr-m48x-3xhh
- cve_id: CVE-2026-137198
- severity: high
- cvss_score: 8.3
- ecosystem: npm
- package: cross-spawn
- installed_version: 7.0.6
- fixed_version: 7.1.0
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/24
- summary: cross-spawn: Argument injection on Windows via backslashes before a double quote

### 22. CVE-2026-137198 — cross-spawn

- advisory_id: GHSA-m6qr-m48x-3xhh
- cve_id: CVE-2026-137198
- severity: high
- cvss_score: 8.3
- ecosystem: npm
- package: cross-spawn
- installed_version: 7.0.6
- fixed_version: 7.1.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/194
- summary: cross-spawn: Argument injection on Windows via backslashes before a double quote

### 23. CVE-2026-101901 — axios

- advisory_id: GHSA-542g-h47m-68v8
- cve_id: CVE-2026-101901
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/123
- summary: Axios: Denial of Service via Unhandled 'error' Event in HTTP/2 ClientHttp2Session Initialization

### 24. CVE-2026-139876 — axios

- advisory_id: GHSA-6746-99mh-37fc
- cve_id: CVE-2026-139876
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.21.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/200
- summary: axios: Prototype-polluted unsubscribe causes an uncaught exception in fetch signal cleanup

### 25. CVE-2026-101906 — axios

- advisory_id: GHSA-mghh-pgcx-3jjj
- cve_id: CVE-2026-101906
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/126
- summary: Axios: ReDoS \(O\(N²\)\) in shouldBypassProxy host normalization, reachable via untrusted redirect Location

### 26. CVE-2026-44487 — axios

- advisory_id: GHSA-p92q-9vqr-4j8v
- cve_id: CVE-2026-44487
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/31
- summary: Axios: Proxy-Authorization Credential Leak to Origin Server Across HTTP-to-HTTPS Redirect in Axios Node.js HTTP Adapter

### 27. CVE-2026-111755 — follow-redirects

- advisory_id: GHSA-8r9p-f939-6h3c
- cve_id: CVE-2026-111755
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: follow-redirects
- installed_version: 1.16.0
- fixed_version: 1.16.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/139
- summary: follow-redirects sensitiveHeaders regex escaping can expose credential headers

### 28. CVE-2026-116689 — follow-redirects

- advisory_id: GHSA-mrwp-f3q8-3g9p
- cve_id: CVE-2026-116689
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: follow-redirects
- installed_version: 1.16.0
- fixed_version: 1.16.2
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/175
- summary: follow-redirects: Cross-realm sensitiveHeaders arrays are discarded and custom credentials can follow redirects

### 29. CVE-2026-111756 — follow-redirects

- advisory_id: GHSA-q3jh-wrc6-jgq8
- cve_id: CVE-2026-111756
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: follow-redirects
- installed_version: 1.16.0
- fixed_version: 1.16.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/140
- summary: follow-redirects array-form headers bypass cross-origin credential stripping

### 30. CVE-2023-54404 — zod

- advisory_id: GHSA-mrhx-c7xc-m3w5
- cve_id: CVE-2023-54404
- severity: high
- cvss_score: 8.2
- ecosystem: npm
- package: zod
- installed_version: 3.25.76
- fixed_version: 4.6.6
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/17
- summary: Zod can exhaust memory while validating oversized constrained collections

### 31. CVE-2026-137197 — cross-spawn

- advisory_id: GHSA-w3gc-668g-rf8f
- cve_id: CVE-2026-137197
- severity: high
- cvss_score: 8.1
- ecosystem: npm
- package: cross-spawn
- installed_version: 7.0.6
- fixed_version: 7.1.1
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/25
- summary: cross-spawn: Command injection on Windows when the command is not a plain program name or path

### 32. CVE-2026-137197 — cross-spawn

- advisory_id: GHSA-w3gc-668g-rf8f
- cve_id: CVE-2026-137197
- severity: high
- cvss_score: 8.1
- ecosystem: npm
- package: cross-spawn
- installed_version: 7.0.6
- fixed_version: 7.1.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/195
- summary: cross-spawn: Command injection on Windows when the command is not a plain program name or path

### 33. CVE-2026-116576 — systeminformation

- advisory_id: GHSA-3f7j-7jwc-fxfj
- cve_id: CVE-2026-116576
- severity: high
- cvss_score: 7.8
- ecosystem: npm
- package: systeminformation
- installed_version: 5.33.3
- fixed_version: 5.33.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/174
- summary: systeminformation vulnerable to Windows command injection in services\(\) through Unicode quotation marks

### 34. CVE-2026-13149 — brace-expansion

- advisory_id: GHSA-3jxr-9vmj-r5cp
- cve_id: CVE-2026-13149
- severity: high
- cvss_score: 7.7
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 2.1.2
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/6
- summary: brace-expansion: DoS via exponential-time expansion of consecutive non-expanding \{\} groups

### 35. CVE-2026-13149 — brace-expansion

- advisory_id: GHSA-3jxr-9vmj-r5cp
- cve_id: CVE-2026-13149
- severity: high
- cvss_score: 7.7
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 1.1.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/60
- summary: brace-expansion: DoS via exponential-time expansion of consecutive non-expanding \{\} groups

### 36. CVE-2026-101905 — axios

- advisory_id: GHSA-m8m8-qj5v-23w3
- cve_id: CVE-2026-101905
- severity: high
- cvss_score: 7.6
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/130
- summary: Axios: Node HTTP adapter prototype-pollution gadget allows request socket hijack via inherited createConnection

### 37. CVE-2026-144292 — dompurify

- advisory_id: GHSA-hrxw-jjj6-2g2j
- cve_id: CVE-2026-144292
- severity: high
- cvss_score: 7.6
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.5.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/193
- summary: DOMPurify SAFE\_FOR\_TEMPLATES bypass: nested \<form\> makes a template expression reassemble when sanitized output is reparsed

### 38. CVE-2026-44488 — axios

- advisory_id: GHSA-777c-7fjr-54vf
- cve_id: CVE-2026-44488
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/32
- summary: Allocation of Resources Without Limits or Throttling in Axios

### 39. CVE-2026-44496 — axios

- advisory_id: GHSA-hfxv-24rg-xrqf
- cve_id: CVE-2026-44496
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/33
- summary: Axios: Regular Expression Denial of Service \(ReDoS\) via Cookie Name Injection

### 40. CVE-2026-44486 — axios

- advisory_id: GHSA-j5f8-grm9-p9fc
- cve_id: CVE-2026-44486
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/30
- summary: Axios: Proxy-Authorization header leaks to redirect target when proxy is re-evaluated to direct connection

### 41. CVE-2026-111181 — body-parser

- advisory_id: GHSA-27r3-jxmh-p828
- cve_id: CVE-2026-111181
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: body-parser
- installed_version: 2.3.0
- fixed_version: 2.4.0
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/18
- summary: body-parser vulnerable to Denial of Service via trailing bytes after a compressed request body

### 42. CVE-2026-102276 — brace-expansion

- advisory_id: GHSA-6j4f-fj2g-mc7p
- cve_id: CVE-2026-102276
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 2.1.5
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/13
- summary: brace-expansion: DoS via uncontrolled recursion in parseCommaParts causing stack exhaustion

### 43. CVE-2026-14257 — brace-expansion

- advisory_id: GHSA-mh99-v99m-4gvg
- cve_id: CVE-2026-14257
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 2.1.3
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/7
- summary: brace-expansion: DoS via unbounded expansion length causing an out-of-memory process crash

### 44. CVE-2026-102278 — brace-expansion

- advisory_id: GHSA-qhr7-859c-m2p7
- cve_id: CVE-2026-102278
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 2.1.6
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/14
- summary: brace-expansion: DoS via uncontrolled recursion on nested brace groups causing stack exhaustion

### 45. CVE-2026-69152 — brace-expansion

- advisory_id: GHSA-rgw5-rvv9-x895
- cve_id: CVE-2026-69152
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 2.1.4
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/8
- summary: brace-expansion: DoS via unbounded intermediate arrays, bypassing the CVE-2026-14257 mitigation

### 46. CVE-2026-73088 — browserslist

- advisory_id: GHSA-73wf-gq98-2v4g
- cve_id: CVE-2026-73088
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: browserslist
- installed_version: 4.28.2
- fixed_version: 4.28.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/88
- summary: Browserslist: Uncaught crash / prototype write via untrusted browserslist-stats.json custom stats \(normalizeStats\)

### 47. CVE-2026-84394 — fast-uri

- advisory_id: GHSA-58mr-gqgx-xq4g
- cve_id: CVE-2026-84394
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: fast-uri
- installed_version: 3.1.6
- fixed_version: 3.1.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/102
- summary: fast-uri vulnerable to host confusion via an unclosed bracket in the URI authority

### 48. CVE-2026-84292 — fast-uri

- advisory_id: GHSA-qw65-cvwx-89v3
- cve_id: CVE-2026-84292
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: fast-uri
- installed_version: 3.1.6
- fixed_version: 3.1.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/103
- summary: fast-uri vulnerable to authority injection via an unvalidated port in serialize

### 49. CVE-2026-84375 — js-yaml

- advisory_id: GHSA-2883-xcg3-v3hh
- cve_id: CVE-2026-84375
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: js-yaml
- installed_version: 4.1.1
- fixed_version: 4.3.2
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/97
- summary: js-yaml: maxTotalMergeKeys does not limit CPU use for empty merge sources

### 50. CVE-2026-59869 — js-yaml

- advisory_id: GHSA-52cp-r559-cp3m
- cve_id: CVE-2026-59869
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: js-yaml
- installed_version: 4.1.1
- fixed_version: 4.3.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/61
- summary: js-yaml: YAML merge-key chains can force quadratic CPU consumption

### 51. GHSA-5p4m-2wfm-xmqj — js-yaml

- advisory_id: GHSA-5p4m-2wfm-xmqj
- cve_id: -
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: js-yaml
- installed_version: 4.1.1
- fixed_version: 4.3.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/83
- summary: JS-YAML: Quadratic CPU consumption in \!\!omap resolution \(3.x and 4.x\) — CVE-2026-59870 fix not backported

### 52. CVE-2026-27904 — minimatch

- advisory_id: GHSA-23c5-xmqv-rm74
- cve_id: CVE-2026-27904
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: minimatch
- installed_version: 10.2.6
- fixed_version: 9.0.7
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/2
- summary: minimatch ReDoS: nested \*\(\) extglobs generate catastrophically backtracking regular expressions

### 53. CVE-2026-27903 — minimatch

- advisory_id: GHSA-7r86-cg39-jmmj
- cve_id: CVE-2026-27903
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: minimatch
- installed_version: 10.2.6
- fixed_version: 9.0.7
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/3
- summary: minimatch has ReDoS: matchOne\(\) combinatorial backtracking via multiple non-adjacent GLOBSTAR segments

### 54. CVE-2026-104850 — @modelcontextprotocol/sdk

- advisory_id: GHSA-6qxp-vccf-f47h
- cve_id: CVE-2026-104850
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: @modelcontextprotocol/sdk
- installed_version: 1.30.0
- fixed_version: 1.31.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/137
- summary: MCP TypeScript SDK: OAuth client could send credentials to an authorization server chosen by the MCP server

### 55. CVE-2026-73646 — postcss

- advisory_id: GHSA-r28c-9q8g-f849
- cve_id: CVE-2026-73646
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: postcss
- installed_version: 8.5.12
- fixed_version: 8.5.18
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/74
- summary: PostCSS: Path Traversal in Previous Source Map Auto-Loading \(sourceMappingURL\) leads to Arbitrary .map File Disclosure

### 56. CVE-2026-139995 — react-router

- advisory_id: GHSA-2rq8-3rm6-2w8f
- cve_id: CVE-2026-139995
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.5
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/186
- summary: React Router: Unauthenticated denial of service via unbounded route-manifest path expansion during SSR document rendering

### 57. CVE-2026-42342 — react-router

- advisory_id: GHSA-8x6r-g9mw-2r78
- cve_id: CVE-2026-42342
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.15.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/29
- summary: React Router vulnerable to DoS via unbounded path expansion in \_\_manifest endpoint

### 58. CVE-2026-6734 — undici

- advisory_id: GHSA-hm92-r4w5-c3mj
- cve_id: CVE-2026-6734
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.28.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/51
- summary: undici vulnerable to cross-origin request routing via SOCKS5 proxy pool reuse

### 59. CVE-2026-87018 — undici

- advisory_id: GHSA-qrxm-fqhp-jwvm
- cve_id: CVE-2026-87018
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.30.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/168
- summary: undici vulnerable to Denial of Service via TLS 1.2 certificate-changing renegotiation

### 60. CVE-2026-109869 — undici

- advisory_id: GHSA-xjj6-f33q-929c
- cve_id: CVE-2026-109869
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.30.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/162
- summary: undici vulnerable to Denial of Service via unhandled error on excessive content-encodings

### 61. CVE-2026-112942 — vite

- advisory_id: GHSA-587h-7wmj-h5pm
- cve_id: CVE-2026-112942
- severity: high
- cvss_score: 7.5
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/145
- summary: launch-editor: \`fs.existsSync\(\)\` existence check can be bypassed on Windows

### 62. CVE-2026-73086 — nanoid

- advisory_id: GHSA-xwg4-73v4-xw9w
- cve_id: CVE-2026-73086
- severity: high
- cvss_score: 7.4
- ecosystem: npm
- package: nanoid
- installed_version: 6.0.2
- fixed_version: 3.3.12
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/90
- summary: nanoid: Integer Overflow or Wraparound

### 63. CVE-2026-139996 — react-router

- advisory_id: GHSA-qhgm-jj2j-75wj
- cve_id: CVE-2026-139996
- severity: high
- cvss_score: 7.4
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.5
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/185
- summary: React Router: Prototype Pollution via Vendored turbo-stream Deserializer

### 64. CVE-2026-109383 — undici

- advisory_id: GHSA-2m5v-pch6-74hx
- cve_id: CVE-2026-109383
- severity: high
- cvss_score: 7.4
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.30.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/169
- summary: undici vulnerable to TLS certificate validation bypass via dropped tls options in Agent

### 65. CVE-2026-13697 — undici

- advisory_id: GHSA-4cwx-7wf7-3272
- cve_id: CVE-2026-13697
- severity: high
- cvss_score: 7.4
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/78
- summary: undici vulnerable to cross-user information disclosure and parse-time crash via degenerate private cache directives

### 66. CVE-2026-109829 — undici

- advisory_id: GHSA-4w7w-5xrc-9h26
- cve_id: CVE-2026-109829
- severity: high
- cvss_score: 7.4
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.30.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/170
- summary: undici vulnerable to cache poisoning and cross-user disclosure via cross-origin redirects

### 67. CVE-2026-9697 — undici

- advisory_id: GHSA-vmh5-mc38-953g
- cve_id: CVE-2026-9697
- severity: high
- cvss_score: 7.4
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.28.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/49
- summary: undici vulnerable to TLS certificate validation bypass via dropped requestTls in SOCKS5 ProxyAgent

### 68. CVE-2026-84961 — undici

- advisory_id: GHSA-w293-vg96-wgc3
- cve_id: CVE-2026-84961
- severity: high
- cvss_score: 7.4
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/107
- summary: undici vulnerable to TLS certificate validation bypass via dropped connect options in BalancedPool

### 69. GHSA-qwww-vcr4-c8h2 — react-router

- advisory_id: GHSA-qwww-vcr4-c8h2
- cve_id: -
- severity: high
- cvss_score: 7.1
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.2
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/85
- summary: React Router: RSC Mode CSRF Bypass Allows Action Execution Before 400 Response

### 70. CVE-2026-101898 — axios

- advisory_id: GHSA-3pq3-5fj3-cg6v
- cve_id: CVE-2026-101898
- severity: high
- cvss_score: 7
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/124
- summary: Axios: HTTP/2 adapter bypasses configured DNS lookup and proxy controls

### 71. CVE-2026-101899 — axios

- advisory_id: GHSA-44g4-m2mj-wpvx
- cve_id: CVE-2026-101899
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/129
- summary: Axios: CIDR-form NO\_PROXY entries are ignored, causing proxy exclusion bypass for internal IP ranges

### 72. CVE-2026-101900 — axios

- advisory_id: GHSA-4hqw-qxg8-jxx2
- cve_id: CVE-2026-101900
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/131
- summary: Axios: Fetch Adapter Header Injection via Inherited FormData getHeaders

### 73. CVE-2026-101902 — axios

- advisory_id: GHSA-9fr6-4gfg-395g
- cve_id: CVE-2026-101902
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/127
- summary: Axios: Prototype-Pollution Gadget in the Default Instance Allows Inherited Object.prototype.method to Override HTTP Method

### 74. CVE-2026-67315 — axios

- advisory_id: GHSA-f4gw-2p7v-4548
- cve_id: CVE-2026-67315
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/62
- summary: Axios: NO\_PROXY bypass for 0.0.0.0 local addresses in axios

### 75. CVE-2026-67321 — axios

- advisory_id: GHSA-hcpx-6fm6-wx23
- cve_id: CVE-2026-67321
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/67
- summary: Axios form serializer maxDepth bypass via \{\} metatoken

### 76. CVE-2026-101904 — axios

- advisory_id: GHSA-j8rh-479h-cp32
- cve_id: CVE-2026-101904
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/132
- summary: Axios: Header Injection via Inherited headers After Minimal Interceptor

### 77. CVE-2026-101908 — axios

- advisory_id: GHSA-vh66-26gq-q6x8
- cve_id: CVE-2026-101908
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.20.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/128
- summary: Axios: Prototype pollution gadget in fetch adapter can alter outbound requests

### 78. CVE-2026-101910 — ip-address

- advisory_id: GHSA-2vr4-cq9g-pvrc
- cve_id: CVE-2026-101910
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: ip-address
- installed_version: 10.5.0
- fixed_version: 10.5.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/100
- summary: ip-address: no classifier recognizes the NAT64 local-use range 64:ff9b:1::/48, allowing SSRF and trust-boundary bypass

### 79. CVE-2026-118764 — minimatch

- advisory_id: GHSA-g3hv-75wg-m249
- cve_id: CVE-2026-118764
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: minimatch
- installed_version: 10.2.6
- fixed_version: 11.0.1
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/20
- summary: minimatch has potential denial of service via globparts amplification

### 80. CVE-2026-118764 — minimatch

- advisory_id: GHSA-g3hv-75wg-m249
- cve_id: CVE-2026-118764
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: minimatch
- installed_version: 10.2.6
- fixed_version: 11.0.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/176
- summary: minimatch has potential denial of service via globparts amplification

### 81. CVE-2026-53667 — react-router

- advisory_id: GHSA-h8fp-f39c-q6mh
- cve_id: CVE-2026-53667
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/71
- summary: React Router: RSCErrorHandler Missing Protocol Validation \(XSS\)

### 82. CVE-2026-53571 — vite

- advisory_id: GHSA-fx2h-pf6j-xcff
- cve_id: CVE-2026-53571
- severity: medium
- cvss_score: 6.9
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.5
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/36
- summary: vite: \`server.fs.deny\` bypass on Windows alternate paths

### 83. CVE-2026-111771 — @modelcontextprotocol/sdk

- advisory_id: GHSA-rvq5-wwqv-78pq
- cve_id: CVE-2026-111771
- severity: medium
- cvss_score: 6.8
- ecosystem: npm
- package: @modelcontextprotocol/sdk
- installed_version: 1.30.0
- fixed_version: 1.32.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/144
- summary: MCP TypeScript SDK: Server bearer authentication accepted tokens issued for another service

### 84. CVE-2026-45819 — baseline-browser-mapping

- advisory_id: GHSA-w5vr-8v7q-w6rv
- cve_id: CVE-2026-45819
- severity: medium
- cvss_score: 6.6
- ecosystem: npm
- package: baseline-browser-mapping
- installed_version: 2.10.24
- fixed_version: 2.11.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/94
- summary: baseline-browser-mapping process termination on invalid input causes denial of service

### 85. CVE-2026-45820 — fflate

- advisory_id: GHSA-px8p-9vwx-vf98
- cve_id: CVE-2026-45820
- severity: medium
- cvss_score: 6.6
- ecosystem: npm
- package: fflate
- installed_version: 0.8.3
- fixed_version: 0.8.3
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/93
- summary: fflate unzipSync can enter an infinite loop when parsing malformed ZIP64 archives

### 86. CVE-2026-33750 — brace-expansion

- advisory_id: GHSA-f886-m6hf-6m8v
- cve_id: CVE-2026-33750
- severity: medium
- cvss_score: 6.5
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 2.0.3
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/4
- summary: brace-expansion: Zero-step sequence causes process hang and memory exhaustion

### 87. CVE-2026-111769 — @modelcontextprotocol/sdk

- advisory_id: GHSA-6prh-2h8m-c8cw
- cve_id: CVE-2026-111769
- severity: medium
- cvss_score: 6.5
- ecosystem: npm
- package: @modelcontextprotocol/sdk
- installed_version: 1.30.0
- fixed_version: 1.32.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/141
- summary: MCP TypeScript client SDK: HTTP client transports and OAuth requests followed cross-origin redirects and re-sent custom headers and request bodies

### 88. CVE-2026-116674 — systeminformation

- advisory_id: GHSA-7648-jmwf-vw7j
- cve_id: CVE-2026-116674
- severity: medium
- cvss_score: 6.5
- ecosystem: npm
- package: systeminformation
- installed_version: 5.33.3
- fixed_version: 5.33.13
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/172
- summary: systeminformation has prototype pollution in \`networkStats\(\)\` via the interface name

### 89. CVE-2026-84933 — undici

- advisory_id: GHSA-2jfj-6hjv-fm6j
- cve_id: CVE-2026-84933
- severity: medium
- cvss_score: 6.5
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/109
- summary: undici vulnerable to cross-user cookie disclosure via Set-Cookie caching in shared caches

### 90. CVE-2026-67313 — axios

- advisory_id: GHSA-42h9-826w-cgv3
- cve_id: CVE-2026-67313
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/59
- summary: Axios: Excessive recursion in formDataToJSON can cause denial of service

### 91. CVE-2026-67319 — axios

- advisory_id: GHSA-7q8q-rj6j-mhjq
- cve_id: CVE-2026-67319
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/66
- summary: Axios: Nested axios option objects can consume polluted prototype values

### 92. CVE-2026-67317 — axios

- advisory_id: GHSA-jqh4-m9w3-8hp9
- cve_id: CVE-2026-67317
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/64
- summary: Axios: Fetch adapter \`ReadableStream\` uploads bypass \`maxBodyLength\`

### 93. CVE-2026-67316 — axios

- advisory_id: GHSA-mmx7-hfxf-jppx
- cve_id: CVE-2026-67316
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/63
- summary: Axios: Prototype pollution gadgets can alter axios request construction

### 94. CVE-2026-67318 — axios

- advisory_id: GHSA-mwf2-3pr3-8698
- cve_id: CVE-2026-67318
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/65
- summary: Axios: HTTP/2 streamed uploads bypass \`maxBodyLength\`

### 95. CVE-2026-67312 — axios

- advisory_id: GHSA-pmv8-rq9r-6j72
- cve_id: CVE-2026-67312
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/57
- summary: Axios: Deep formToJSON Key Recursion Can Cause Denial of Service

### 96. CVE-2026-67314 — axios

- advisory_id: GHSA-xj6q-8x83-jv6g
- cve_id: CVE-2026-67314
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/58
- summary: Axios: Prototype pollution auth subfields can inject Basic auth

### 97. CVE-2026-118773 — glob

- advisory_id: GHSA-3g3m-2fjr-6pw4
- cve_id: CVE-2026-118773
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: glob
- installed_version: 10.5.0
- fixed_version: 13.0.7
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/21
- summary: Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal

### 98. CVE-2026-101912 — ip-address

- advisory_id: GHSA-j6r3-76f7-8jcv
- cve_id: CVE-2026-101912
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: ip-address
- installed_version: 10.5.0
- fixed_version: 10.7.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/121
- summary: ip-address: isInSubnet\(\) and isHostInSubnet\(\) compare addresses of different families as if they shared an address space, allowing an allowlist check to admit an address outside its range

### 99. CVE-2026-101913 — ip-address

- advisory_id: GHSA-rpw4-54j3-4h4q
- cve_id: CVE-2026-101913
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: ip-address
- installed_version: 10.5.0
- fixed_version: 10.5.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/101
- summary: ip-address: Address6.isLinkLocal\(\) recognizes fe80::/64 rather than fe80::/10, allowing SSRF and trust-boundary bypass to on-link hosts

### 100. CVE-2026-69153 — postcss

- advisory_id: GHSA-fxqj-rqcc-2cmp
- cve_id: CVE-2026-69153
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: postcss
- installed_version: 8.5.12
- fixed_version: 8.5.23
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/77
- summary: PostCSS: incomplete fix of GHSA-6g55-p6wh-862q — attacker-controlled sourceMappingURL reads arbitrary .map files when \`from\` is unset

### 101. CVE-2026-82417 — qs

- advisory_id: GHSA-4mjr-xmp4-gh2g
- cve_id: CVE-2026-82417
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: qs
- installed_version: 6.15.3
- fixed_version: 6.16.0
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/9
- summary: qs: Denial of Service via Attacker Controlled isBuffer

### 102. CVE-2026-110816 — qs

- advisory_id: GHSA-6pq8-jhm2-2vcw
- cve_id: CVE-2026-110816
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: qs
- installed_version: 6.15.3
- fixed_version: 6.16.1
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/19
- summary: qs : qs.stringify with arrayFormat 'comma' throws an uncaught TypeError on array elements carrying a non-callable own toString \(DoS\)

### 103. CVE-2026-110816 — qs

- advisory_id: GHSA-6pq8-jhm2-2vcw
- cve_id: CVE-2026-110816
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: qs
- installed_version: 6.15.3
- fixed_version: 6.16.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/164
- summary: qs : qs.stringify with arrayFormat 'comma' throws an uncaught TypeError on array elements carrying a non-callable own toString \(DoS\)

### 104. CVE-2026-82562 — qs

- advisory_id: GHSA-x5fp-wj9c-mxmx
- cve_id: CVE-2026-82562
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: qs
- installed_version: 6.15.3
- fixed_version: 6.16.0
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/10
- summary: qs array-limit bypass via bracket-key comma parsing

### 105. CVE-2026-41907 — uuid

- advisory_id: GHSA-w5hq-g745-h8pq
- cve_id: CVE-2026-41907
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: uuid
- installed_version: 11.1.1
- fixed_version: 11.1.1
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/5
- summary: uuid: Missing buffer bounds check in v3/v5/v6 when buf is provided

### 106. CVE-2026-112943 — vite

- advisory_id: GHSA-698v-4r3x-3vcv
- cve_id: CVE-2026-112943
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/143
- summary: launch-editor: escapeCmdArgs\(\) omits % escaping on Windows

### 107. CVE-2026-112944 — vite

- advisory_id: GHSA-r825-w8mm-5pxw
- cve_id: CVE-2026-112944
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/146
- summary: launch-editor: Editor CLI flag misinterpretation causing arbitrary command execution for some editors

### 108. CVE-2026-112946 — vite

- advisory_id: GHSA-rq7h-c2jc-7f22
- cve_id: CVE-2026-112946
- severity: medium
- cvss_score: 6.3
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/148
- summary: Vite: Files outside \`server.fs.allow\` could be served when project paths match system paths on non-Windows machine

### 109. CVE-2026-65902 — dompurify

- advisory_id: GHSA-76mc-f452-cxcm
- cve_id: CVE-2026-65902
- severity: medium
- cvss_score: 6.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/41
- summary: DOMPurify: Hook mutation of \`data.allowedTags\` / \`data.allowedAttributes\` permanently pollutes \`DEFAULT\_ALLOWED\_TAGS\` / \`DEFAULT\_ALLOWED\_ATTR\`

### 110. CVE-2026-49458 — dompurify

- advisory_id: GHSA-hpcv-96wg-7vj8
- cve_id: CVE-2026-49458
- severity: medium
- cvss_score: 6.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.6
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/40
- summary: DOMPurify: Cross-realm IN\_PLACE sanitization leaves executable markup intact via realm-bound \`instanceof\` checks

### 111. CVE-2026-49459 — dompurify

- advisory_id: GHSA-r47g-fvhr-h676
- cve_id: CVE-2026-49459
- severity: medium
- cvss_score: 6.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.6
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/39
- summary: DOMPurify: IN\_PLACE mode preserves attributes of a clobbered root element, allowing XSS via attacker-controlled root DOM

### 112. CVE-2026-110306 — fast-uri

- advisory_id: GHSA-w74x-v6f9-j3xg
- cve_id: CVE-2026-110306
- severity: medium
- cvss_score: 6.1
- ecosystem: npm
- package: fast-uri
- installed_version: 3.1.6
- fixed_version: 3.1.9
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/159
- summary: fast-uri vulnerable to URI scheme spoofing via percent-encoded scheme decoding

### 113. CVE-2026-53666 — react-router

- advisory_id: GHSA-337j-9hxr-rhxg
- cve_id: CVE-2026-53666
- severity: medium
- cvss_score: 6.1
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/70
- summary: React Router: Arbitrary Constructor Injection via deserializeErrors\(\) in React Router SSR Hydration

### 114. CVE-2026-144616 — axios

- advisory_id: GHSA-26pv-57r2-4g6r
- cve_id: CVE-2026-144616
- severity: medium
- cvss_score: 6
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.22.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/204
- summary: Axios: allowAbsoluteUrls bypass can redirect requests from a slash-only baseURL

### 115. CVE-2026-139999 — react-router

- advisory_id: GHSA-8wpx-2pj4-ggvx
- cve_id: CVE-2026-139999
- severity: medium
- cvss_score: 6
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.3
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/190
- summary: React Router: Cross-scheme CSRF bypass in Origin validation

### 116. CVE-2026-144684 — postcss-selector-parser

- advisory_id: GHSA-67xj-gfww-g738
- cve_id: CVE-2026-144684
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: postcss-selector-parser
- installed_version: 7.1.5
- fixed_version: 7.1.8
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/201
- summary: postcss-selector-parser: Quadratic complexity in selector parsing allows CPU exhaustion

### 117. CVE-2026-104844 — postcss-selector-parser

- advisory_id: GHSA-rj75-hqrm-r3gf
- cve_id: CVE-2026-104844
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: postcss-selector-parser
- installed_version: 7.1.5
- fixed_version: 7.1.6
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/163
- summary: PostCSS: Quadratic complexity in flat selector parsing allows CPU exhaustion

### 118. CVE-2026-109932 — undici

- advisory_id: GHSA-9fm3-97px-rjf6
- cve_id: CVE-2026-109932
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.30.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/167
- summary: undici WebSocket client vulnerable to Denial of Service via unbounded automatic PONG buffering

### 119. CVE-2026-14643 — undici

- advisory_id: GHSA-jr45-8vmc-qm54
- cve_id: CVE-2026-14643
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/81
- summary: undici vulnerable to cross-user information disclosure via whitespace around equals in Cache-Control directives

### 120. CVE-2026-9679 — undici

- advisory_id: GHSA-p88m-4jfj-68fv
- cve_id: CVE-2026-9679
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.28.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/53
- summary: undici vulnerable to HTTP header injection via Set-Cookie percent-decoding

### 121. CVE-2026-18149 — undici

- advisory_id: GHSA-pmjh-fq2x-6v4x
- cve_id: CVE-2026-18149
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/113
- summary: undici vulnerable to Denial of Service via orphaned RetryHandler response body

### 122. CVE-2026-9678 — undici

- advisory_id: GHSA-pr7r-676h-xcf6
- cve_id: CVE-2026-9678
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.28.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/48
- summary: undici vulnerable to cross-user information disclosure via shared cache whitespace bypass

### 123. CVE-2026-84373 — vitest

- advisory_id: GHSA-82fw-gwwq-j7x9
- cve_id: CVE-2026-84373
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: vitest
- installed_version: 4.1.5
- fixed_version: 4.1.11
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/96
- summary: Vitest: Path Traversal / Arbitrary File Read via @vitest/mocker Redirect Mock

### 124. CVE-2026-84373 — @vitest/mocker

- advisory_id: GHSA-82fw-gwwq-j7x9
- cve_id: CVE-2026-84373
- severity: medium
- cvss_score: 5.9
- ecosystem: npm
- package: @vitest/mocker
- installed_version: 4.1.5
- fixed_version: 4.1.11
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/95
- summary: Vitest: Path Traversal / Arbitrary File Read via @vitest/mocker Redirect Mock

### 125. CVE-2026-53632 — vite

- advisory_id: GHSA-v6wh-96g9-6wx3
- cve_id: CVE-2026-53632
- severity: medium
- cvss_score: 5.5
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.5
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/37
- summary: launch-editor: NTLMv2 hash disclosure via UNC path handling on Windows

### 126. CVE-2026-140006 — minimatch

- advisory_id: GHSA-c859-jr93-m5j4
- cve_id: CVE-2026-140006
- severity: medium
- cvss_score: 5.4
- ecosystem: npm
- package: minimatch
- installed_version: 10.2.6
- fixed_version: 11.0.8
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/23
- summary: minimatch: minimatch.escape\(\) output matches more or less than the literal input

### 127. CVE-2026-140006 — minimatch

- advisory_id: GHSA-c859-jr93-m5j4
- cve_id: CVE-2026-140006
- severity: medium
- cvss_score: 5.4
- ecosystem: npm
- package: minimatch
- installed_version: 10.2.6
- fixed_version: 11.0.8
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/188
- summary: minimatch: minimatch.escape\(\) output matches more or less than the literal input

### 128. CVE-2026-102277 — brace-expansion

- advisory_id: GHSA-q2hr-2g5m-vwhr
- cve_id: CVE-2026-102277
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 2.1.7
- manifest_path: api/package-lock.json
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/15
- summary: brace-expansion: Quadratic-time expansion of the \`\{a\},b\}\` rewrite causes CPU denial of service

### 129. CVE-2026-102277 — brace-expansion

- advisory_id: GHSA-q2hr-2g5m-vwhr
- cve_id: CVE-2026-102277
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: brace-expansion
- installed_version: 5.0.9
- fixed_version: 5.0.12
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/118
- summary: brace-expansion: Quadratic-time expansion of the \`\{a\},b\}\` rewrite causes CPU denial of service

### 130. CVE-2026-126355 — hono

- advisory_id: GHSA-46wx-v44x-9hh2
- cve_id: CVE-2026-126355
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/183
- summary: Hono: \`csrf\(\)\` does not check requests sent by hyperlink auditing \(\`text/ping\`\)

### 131. CVE-2026-126356 — hono

- advisory_id: GHSA-4h7h-rv7c-7m2v
- cve_id: CVE-2026-126356
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/182
- summary: Hono: \`validator\('form'\)\` skips validation for \`multipart/form-data\` requests with extra parameters

### 132. CVE-2026-126357 — hono

- advisory_id: GHSA-4m76-xfj5-7975
- cve_id: CVE-2026-126357
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/181
- summary: Hono: \`mount\(\)\` and \`app.mount\(\)\` can forward a path that bypasses middleware scoped inside the mount prefix

### 133. CVE-2026-111757 — hono

- advisory_id: GHSA-5r4p-p66f-jhc7
- cve_id: CVE-2026-111757
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.11
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/138
- summary: Hono: \`serveStatic\` decodes the request path a second time, leading to bypass of middleware on static paths

### 134. CVE-2026-126358 — hono

- advisory_id: GHSA-h7mg-cq63-vhpq
- cve_id: CVE-2026-126358
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/180
- summary: Hono: RegExpRouter skips wildcard middleware for some route sets and for paths with an encoded line terminator

### 135. CVE-2026-126210 — @hono/node-server

- advisory_id: GHSA-jpvv-r467-5p4w
- cve_id: CVE-2026-126210
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: @hono/node-server
- installed_version: 2.1.1
- fixed_version: 2.1.6
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/177
- summary: @hono/node-server: Backslash in the request path is parsed as a path separator, bypassing path-based access control at a reverse proxy

### 136. CVE-2026-118663 — @hono/node-server

- advisory_id: GHSA-rmxm-3fg6-px4f
- cve_id: CVE-2026-118663
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: @hono/node-server
- installed_version: 2.1.1
- fixed_version: 2.1.3
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/171
- summary: @hono/node-server: \`serveStatic\` decodes the request path a second time, leading to bypass of middleware on static paths

### 137. CVE-2026-53550 — js-yaml

- advisory_id: GHSA-h67p-54hq-rp68
- cve_id: CVE-2026-53550
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: js-yaml
- installed_version: 4.1.1
- fixed_version: 4.2.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/55
- summary: JS-YAML: Quadratic-complexity DoS in merge key handling via repeated aliases

### 138. CVE-2026-139997 — react-router

- advisory_id: GHSA-7m2v-44vx-v55w
- cve_id: CVE-2026-139997
- severity: medium
- cvss_score: 5.3
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.3
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/189
- summary: React Router: Open redirect via tab character in redirect\(\) paths — bypass of the CVE-2026-53669 / CVE-2026-40181 normalization

### 139. GHSA-55q2-fjhq-7xh7 — dompurify

- advisory_id: GHSA-55q2-fjhq-7xh7
- cve_id: -
- severity: medium
- cvss_score: 5.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.13
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/84
- summary: DOMPurify: IN\_PLACE hook removal leaves a detached subtree executable, causing XSS

### 140. CVE-2026-65898 — dompurify

- advisory_id: GHSA-cmwh-pvxp-8882
- cve_id: CVE-2026-65898
- severity: medium
- cvss_score: 5.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.11
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/47
- summary: DOMPurify: Permanent \`ALLOWED\_ATTR\` pollution via \`setConfig\(\)\` bypassing the hook clone-guard \(incomplete fix of the 3.4.7 hook-pollution patch\)

### 141. CVE-2026-140391 — dompurify

- advisory_id: GHSA-qm7q-q8h9-jg8q
- cve_id: CVE-2026-140391
- severity: medium
- cvss_score: 5.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.18
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/192
- summary: DOMPurify: SAFE\_FOR\_TEMPLATES bypass: template expressions reassemble when sanitized output is reparsed \(nested \<form\> and orphaned end tags\)

### 142. CVE-2026-49978 — dompurify

- advisory_id: GHSA-rp9w-3fw7-7cwq
- cve_id: CVE-2026-49978
- severity: medium
- cvss_score: 5.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/43
- summary: DOMPurify IN\_PLACE Sanitization Bypass via Attached Shadow Root Inside \<template\>.content

### 143. CVE-2026-112148 — @line/liff

- advisory_id: GHSA-wppr-qmp4-w627
- cve_id: CVE-2026-112148
- severity: medium
- cvss_score: 5.1
- ecosystem: npm
- package: @line/liff
- installed_version: 2.28.0
- fixed_version: 2.31.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/203
- summary: line/liff: DOM-based cross-site scripting

### 144. CVE-2026-53669 — react-router

- advisory_id: GHSA-wrjc-x8rr-h8h6
- cve_id: CVE-2026-53669
- severity: medium
- cvss_score: 5.1
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/72
- summary: React Router: Open redirect via backslash in \<Link\> and useNavigate \(CVE-2025-68470 bypass\)

### 145. CVE-2026-44490 — axios

- advisory_id: GHSA-898c-q2cr-xwhg
- cve_id: CVE-2026-44490
- severity: medium
- cvss_score: 4.8
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/27
- summary: axios has DoS & Header Injection via Prototype Pollution Read-Side Gadgets in axios merge functions

### 146. CVE-2026-110180 — fast-uri

- advisory_id: GHSA-wjr9-j795-jxcr
- cve_id: CVE-2026-110180
- severity: medium
- cvss_score: 4.8
- ecosystem: npm
- package: fast-uri
- installed_version: 3.1.6
- fixed_version: 3.1.9
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/157
- summary: fast-uri vulnerable to host confusion via unchecked WHATWG host canonicalization

### 147. CVE-2026-16728 — undici

- advisory_id: GHSA-8xcm-r25x-g524
- cve_id: CVE-2026-16728
- severity: medium
- cvss_score: 4.8
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/79
- summary: undici vulnerable to downstream response desynchronization via retry interceptor

### 148. CVE-2026-16729 — undici

- advisory_id: GHSA-v3r7-h72x-cjcm
- cve_id: CVE-2026-16729
- severity: medium
- cvss_score: 4.8
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/80
- summary: undici vulnerable to cookie attribute injection via unsanitized domain and unparsed setCookie fields

### 149. CVE-2026-93981 — hono

- advisory_id: GHSA-hxh3-vqpv-xpqv
- cve_id: CVE-2026-93981
- severity: medium
- cvss_score: 4.7
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/133
- summary: hono/jsx renders plain strings unescaped in boundary components, leading to XSS

### 150. CVE-2026-139994 — react-router

- advisory_id: GHSA-mjj8-rxh9-q8f5
- cve_id: CVE-2026-139994
- severity: medium
- cvss_score: 4.7
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.18.4
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/184
- summary: React Router: Cross-site Scripting due to escapeHtml use in meta refresh HTML attributes

### 151. CVE-2026-112949 — @vitest/mocker

- advisory_id: GHSA-qxg6-89mg-rqv8
- cve_id: CVE-2026-112949
- severity: medium
- cvss_score: 4.7
- ecosystem: npm
- package: @vitest/mocker
- installed_version: 4.1.5
- fixed_version: 4.1.12
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/150
- summary: Vitest: Code injection via unauthenticated manual mock registration

### 152. CVE-2026-15157 — undici

- advisory_id: GHSA-m8rv-5g2x-5cg5
- cve_id: CVE-2026-15157
- severity: medium
- cvss_score: 4.2
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/82
- summary: undici vulnerable to CRLF Injection via blob-like body 'type' property

### 153. CVE-2026-44489 — axios

- advisory_id: GHSA-654m-c8p4-x5fp
- cve_id: CVE-2026-44489
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: axios
- installed_version: 1.15.2
- fixed_version: 1.16.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/26
- summary: Axios has a Patch Bypass: Proxy-Authorization Header Injection via Prototype Pollution — Incomplete Null-Prototype Fix

### 154. CVE-2026-110725 — fast-uri

- advisory_id: GHSA-333x-w4r6-6crp
- cve_id: CVE-2026-110725
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: fast-uri
- installed_version: 3.1.6
- fixed_version: 3.1.9
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/156
- summary: fast-uri vulnerable to scheme injection via an unescaped first-segment colon in suffix references

### 155. CVE-2026-110095 — fast-uri

- advisory_id: GHSA-xhq7-xmqj-769h
- cve_id: CVE-2026-110095
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: fast-uri
- installed_version: 3.1.6
- fixed_version: 3.1.9
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/158
- summary: fast-uri vulnerable to improper path equivalence in relative reference normalization

### 156. CVE-2026-154431 — hono

- advisory_id: GHSA-fchq-xxfc-3c5m
- cve_id: CVE-2026-154431
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.26
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/202
- summary: Hono: AWS Lambda adapters put the \`Host\` header into the request URL without a check, leading to path confusion behind an Application Load Balancer

### 157. CVE-2026-84947 — undici

- advisory_id: GHSA-2gqq-gqf2-x968
- cve_id: CVE-2026-84947
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/108
- summary: undici vulnerable to response truncation via oversized chunked responses in the dump interceptor

### 158. CVE-2026-6733 — undici

- advisory_id: GHSA-35p6-xmwp-9g52
- cve_id: CVE-2026-6733
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.28.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/50
- summary: undici vulnerable to HTTP response queue poisoning via keep-alive socket reuse

### 159. CVE-2026-85008 — undici

- advisory_id: GHSA-8436-99hf-9mmv
- cve_id: CVE-2026-85008
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/106
- summary: undici vulnerable to caching and replay of unsafe HTTP method responses

### 160. CVE-2026-11525 — undici

- advisory_id: GHSA-g8m3-5g58-fq7m
- cve_id: CVE-2026-11525
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.28.0
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/54
- summary: undici vulnerable to Set-Cookie SameSite attribute downgrade via permissive substring matching

### 161. CVE-2026-18540 — undici

- advisory_id: GHSA-r53p-7pc4-xj5r
- cve_id: CVE-2026-18540
- severity: low
- cvss_score: 3.7
- ecosystem: npm
- package: undici
- installed_version: 7.25.0
- fixed_version: 7.29.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/112
- summary: undici vulnerable to downstream response splitting via retry interceptor

### 162. CVE-2026-126359 — hono

- advisory_id: GHSA-3gg2-335m-rxc6
- cve_id: CVE-2026-126359
- severity: low
- cvss_score: 3.4
- ecosystem: npm
- package: hono
- installed_version: 4.13.5
- fixed_version: 4.13.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/179
- summary: Hono: \`css\` helper does not escape a closing tag split between the template and an interpolated value, allowing HTML injection

### 163. CVE-2026-116673 — systeminformation

- advisory_id: GHSA-4vjg-vx72-qq4g
- cve_id: CVE-2026-116673
- severity: low
- cvss_score: 3.3
- ecosystem: npm
- package: systeminformation
- installed_version: 5.33.3
- fixed_version: 5.33.14
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/173
- summary: systeminformation has path traversal in Linux networkStats\(\) that allows symlink-based file disclosure outside /sys/class/net

### 164. CVE-2026-49356 — @babel/core

- advisory_id: GHSA-4x5r-pxfx-6jf8
- cve_id: CVE-2026-49356
- severity: low
- cvss_score: 3.2
- ecosystem: npm
- package: @babel/core
- installed_version: 7.29.0
- fixed_version: 7.29.6
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/35
- summary: @babel/core: Arbitrary File Read via sourceMappingURL Comment

### 165. CVE-2026-53663 — react-router

- advisory_id: GHSA-84g9-w2xq-vcv6
- cve_id: CVE-2026-53663
- severity: low
- cvss_score: 3.1
- ecosystem: npm
- package: react-router
- installed_version: 7.14.2
- fixed_version: 7.15.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/45
- summary: React Router: Potential CSRF via PUT/PATCH/DELETE document requests

### 166. GHSA-g7r4-m6w7-qqqr — esbuild

- advisory_id: GHSA-g7r4-m6w7-qqqr
- cve_id: -
- severity: low
- cvss_score: 2.5
- ecosystem: npm
- package: esbuild
- installed_version: 0.27.7
- fixed_version: 0.28.1
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/34
- summary: esbuild allows arbitrary file read when running the development server on Windows

### 167. GHSA-mrv2-3pqr-j5jr — dompurify

- advisory_id: GHSA-mrv2-3pqr-j5jr
- cve_id: -
- severity: low
- cvss_score: 2.3
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.17
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/153
- summary: DOMPurify IN\_PLACE: hook that removes a parent or sibling leaves the detached subtree's event handlers armed \(incomplete fix for GHSA-p98j-92pf-mc4p\)

### 168. CVE-2026-66010 — dompurify

- advisory_id: GHSA-c2j3-45gr-mqc4
- cve_id: CVE-2026-66010
- severity: low
- cvss_score: 2.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.12
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/69
- summary: DOMPurify: \`CUSTOM\_ELEMENT\_HANDLING\` bypasses \`afterSanitizeElements\` for allowed custom elements.

### 169. CVE-2026-65899 — dompurify

- advisory_id: GHSA-vxr8-fq34-vvx9
- cve_id: CVE-2026-65899
- severity: low
- cvss_score: 2.1
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.9
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/46
- summary: DOMPurify: Trusted Types policy survives \`clearConfig\(\)\` and can poison later \`RETURN\_TRUSTED\_TYPE\` output

### 170. CVE-2026-112945 — vite

- advisory_id: GHSA-9jrq-w75r-8gcw
- cve_id: CVE-2026-112945
- severity: low
- cvss_score: 2.1
- ecosystem: npm
- package: vite
- installed_version: 7.3.2
- fixed_version: 7.3.7
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/149
- summary: Vite: Cross origin script execution through Vite custom middleware

### 171. CVE-2026-65900 — dompurify

- advisory_id: GHSA-gvmj-g25r-r7wr
- cve_id: CVE-2026-65900
- severity: low
- cvss_score: 2
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.8
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/44
- summary: DOMPurify: SAFE\_FOR\_TEMPLATES bypass - template expressions survive sanitization inside \<template\> content when using DOM output modes

### 172. GHSA-6688-9rhm-gjv2 — dompurify

- advisory_id: GHSA-6688-9rhm-gjv2
- cve_id: -
- severity: low
- cvss_score: -
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.16
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/136
- summary: DOMPurify: IN\_PLACE returns a force-removed rawtext root whose text carries attacker markup — pure HTML reparse executes

### 173. GHSA-c6gr-qvv4-5v3f — dompurify

- advisory_id: GHSA-c6gr-qvv4-5v3f
- cve_id: -
- severity: low
- cvss_score: -
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: 3.4.17
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/152
- summary: DOMPurify: SMIL attributeName=href guard is skipped when PARSER\_MEDIA\_TYPE is application/xhtml\+xml

### 174. CVE-2026-65901 — dompurify

- advisory_id: GHSA-x4vx-rjvf-j5p4
- cve_id: CVE-2026-65901
- severity: low
- cvss_score: -
- ecosystem: npm
- package: dompurify
- installed_version: 3.4.1
- fixed_version: -
- manifest_path: pnpm-lock.yaml
- relationship: unknown
- tracking_status: open
- due_date: -
- overdue: no
- flags: new
- owner_email: -
- tracking_note: -
- detected_at: 2026-12-24T01:54:07.811Z
- advisory_url: https://github.com/edgentauems-com-tw/Genpic-master/security/dependabot/42
- summary: DOMPurify: \`IN\_PLACE\` mode trusts attacker-controlled \`nodeName\` on live non-form nodes, allowing script retention and XSS via attacker-supplied DOM objects

