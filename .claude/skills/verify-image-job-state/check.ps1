#Requires -Version 7
# 用法：pwsh check.ps1 [-Broken]
# 預設檢查真實設定，應通過；-Broken 檢查移除 attempts 守衛的變體，應失敗（證明檢查有牙齒）。
param([switch]$Broken)

$here = $PSScriptRoot
$tools = Join-Path $env:TEMP "tla"
$jar = Join-Path $tools "tla2tools.jar"
New-Item -ItemType Directory -Force $tools | Out-Null
if (-not (Test-Path $jar)) {
    curl.exe -sL -o $jar https://github.com/tlaplus/tlaplus/releases/download/v1.8.0/tla2tools.jar
}

$cfg = if ($Broken) { "ImageJobBroken.cfg" } else { "ImageJob.cfg" }
$meta = Join-Path $tools "states"
java -XX:+UseParallelGC -cp $jar tlc2.TLC -config (Join-Path $here $cfg) -metadir $meta -cleanup -deadlock -nowarning (Join-Path $here "ImageJob.tla")
exit $LASTEXITCODE
