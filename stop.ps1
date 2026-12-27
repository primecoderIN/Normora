$ErrorActionPreference = "Stop"

Write-Host "Stopping all services with docker compose..." -ForegroundColor Green
docker compose down
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to stop services (docker compose exited with code $LASTEXITCODE)." -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host "Services stopped successfully!" -ForegroundColor Green
