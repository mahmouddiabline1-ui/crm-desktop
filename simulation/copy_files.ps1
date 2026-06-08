# PowerShell script to copy CRM files to simulation

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Setting up CRM in Simulation" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$sourceDir = "..\crm-frontend"
$bootstrapDir = "..\bootstrap-4.4.1"

# Copy index.html
Write-Host "[1/3] Copying index.html..." -ForegroundColor Yellow
if (Test-Path "$sourceDir\index.html") {
    Copy-Item "$sourceDir\index.html" -Destination "index.html" -Force
    Write-Host "✅ index.html copied" -ForegroundColor Green
} else {
    Write-Host "❌ index.html not found" -ForegroundColor Red
}

# Copy Bootstrap
Write-Host ""
Write-Host "[2/3] Copying Bootstrap..." -ForegroundColor Yellow
if (Test-Path $bootstrapDir) {
    if (Test-Path "bootstrap-4.4.1") {
        Remove-Item "bootstrap-4.4.1" -Recurse -Force
    }
    Copy-Item $bootstrapDir -Destination "bootstrap-4.4.1" -Recurse -Force
    Write-Host "✅ Bootstrap copied" -ForegroundColor Green
} else {
    Write-Host "⚠️  Bootstrap not found - using CDN instead" -ForegroundColor Yellow
}

# Update ML API URL
Write-Host ""
Write-Host "[3/3] Updating ML API URL to localhost:8000..." -ForegroundColor Yellow
if (Test-Path "index.html") {
    $content = Get-Content "index.html" -Raw -Encoding UTF8
    $content = $content -replace 'localhost:8001', 'localhost:8000'
    $content = $content -replace 'localhost:5000', 'localhost:8000'
    [System.IO.File]::WriteAllText("$PWD\index.html", $content, [System.Text.Encoding]::UTF8)
    Write-Host "✅ API URL updated" -ForegroundColor Green
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Install dependencies: install_simple.bat" -ForegroundColor White
Write-Host "  2. Start API: python app.py" -ForegroundColor White
Write-Host "  3. Open index.html in browser" -ForegroundColor White
Write-Host ""





