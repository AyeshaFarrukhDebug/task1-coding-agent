# Run all three microservices locally (no Docker required)
# Usage: .\run-local.ps1

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

Write-Host "Installing dependencies..."
npm run install:all

Write-Host ""
Write-Host "Starting all services in this window (Ctrl+C to stop)..."
Write-Host "Open a second terminal and run: npm run demo"
Write-Host ""

node scripts/start-all.js
