$ErrorActionPreference = "Stop"

$envFile = ".env"
$envContent = @"
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password
POSTGRES_DB=normoradb
KEYCLOAK_ADMIN=admin
KEYCLOAK_ADMIN_PASSWORD=admin
MINIO_ROOT_USER=admin
MINIO_ROOT_PASSWORD=password
ASPNETCORE_ENVIRONMENT=Development
PGADMIN_DEFAULT_EMAIL=admin@normora.com
PGADMIN_DEFAULT_PASSWORD=admin
RESEND_API_KEY=
RESEND_FROM_EMAIL=onboarding@resend.dev
DEV_OVERRIDE_EMAIL=
REDIS_CONNECTION=
"@

if (-not (Test-Path $envFile)) {
    Write-Host "Creating .env file with default values..." -ForegroundColor Green
    $envContent | Out-File -FilePath $envFile -Encoding utf8
} else {
    Write-Host ".env file already exists. Skipping creation..." -ForegroundColor Yellow
}

if (Test-Path "realm-export-live.json") {
    Write-Host "Found realm-export-live.json. Using it for Keycloak initialization to keep secrets uncommitted..." -ForegroundColor Cyan
    $env:KEYCLOAK_REALM_EXPORT = "./realm-export-live.json"
} else {
    Write-Host "No realm-export-live.json found. Using default committed realm export..." -ForegroundColor Cyan
    $env:KEYCLOAK_REALM_EXPORT = "./infrastructure/keycloak/realm-export.json"
}

Write-Host "Starting all services with docker compose..." -ForegroundColor Green
docker compose up -d --build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to start services (docker compose exited with code $LASTEXITCODE)." -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host "Services started successfully!" -ForegroundColor Green
