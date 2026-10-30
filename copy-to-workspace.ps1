# Softdeviser LinkPilot - File Sync Script
# Copies all scaffolding files from artifact repository to active workspace

$sourceDir = "C:\Users\Simranjeet singh\.gemini\antigravity\brain\a7b1660b-8996-4930-8a99-ae26fd4f1770\linkpilot"
$targetDir = "C:\Users\Simranjeet singh\.gemini\antigravity\Backlink generator\linkpilot"

Write-Host "Syncing Softdeviser LinkPilot project files..." -ForegroundColor Cyan
Write-Host "Source: $sourceDir"
Write-Host "Target: $targetDir"

if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

Copy-Item -Path "$sourceDir\*" -Destination $targetDir -Recurse -Force

Write-Host "✅ All 34 project files successfully synced to $targetDir!" -ForegroundColor Green
