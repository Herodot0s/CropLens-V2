<#
.SYNOPSIS
Starts the local CropLens V2 FastAPI inference server (bound strictly to 127.0.0.1)
and exposes it via a Cloudflare Tunnel (Named Tunnel primary, Quick Tunnel fallback).

.EXAMPLE
.\scripts\start-inference-tunnel.ps1 -NamedTunnel croplens-api

.EXAMPLE
.\scripts\start-inference-tunnel.ps1 -QuickTunnel
#>
[CmdletBinding()]
param(
    [string]$NamedTunnel = "",
    [switch]$QuickTunnel,
    [int]$Port = 8000,
    [string]$PythonExe = "py"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $RepoRoot

$serverProc = $null

try {
    # 1. Verify cloudflared CLI is installed
    $cloudflaredCmd = Get-Command cloudflared -ErrorAction SilentlyContinue
    if (-not $cloudflaredCmd) {
        Write-Host ""
        Write-Error (
            "cloudflared is not installed or not on PATH.`n" +
            "Install it via winget:  winget install --id Cloudflare.cloudflared`n" +
            "Or download from: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"
        )
        exit 1
    }

    # 2. Check FASTAPI_API_KEY in environment or root .env
    $apiKey = $env:FASTAPI_API_KEY
    $envPath = Join-Path $RepoRoot ".env"
    if (-not $apiKey -and (Test-Path $envPath)) {
        foreach ($line in Get-Content $envPath) {
            $trimmed = $line.Trim()
            if ($trimmed -match "^FASTAPI_API_KEY\s*=\s*(.+)$") {
                $val = $Matches[1].Trim().Trim('"').Trim("'")
                if ($val) {
                    $apiKey = $val
                    break
                }
            }
        }
    }

    if ([string]::IsNullOrWhiteSpace($apiKey)) {
        Write-Warning (
            "FASTAPI_API_KEY is NOT set in environment or .env! " +
            "Exposing /api/predict and /api/advisory over a public tunnel without FASTAPI_API_KEY " +
            "allows unauthenticated callers to hit your GPU and Gemini quota."
        )
    } else {
        Write-Host "[OK] FASTAPI_API_KEY detected; X-CropLens-Api-Key protection enabled." -ForegroundColor Green
    }

    # 3. Launch FastAPI bound strictly to loopback (127.0.0.1)
    Write-Host "Starting CropLens FastAPI inference server on http://127.0.0.1:$Port ..." -ForegroundColor Cyan
    $serverProc = Start-Process -FilePath $PythonExe `
        -ArgumentList "-m", "uvicorn", "server:app", "--host", "127.0.0.1", "--port", "$Port" `
        -WorkingDirectory $RepoRoot `
        -PassThru `
        -NoNewWindow

    # 4. Wait until /api/health responds (up to 60s for PyTorch + DINOv3 model load)
    $healthUrl = "http://127.0.0.1:$Port/api/health"
    $ready = $false
    $deadline = (Get-Date).AddSeconds(60)
    while ((Get-Date) -lt $deadline) {
        if ($serverProc.HasExited) {
            throw "FastAPI server exited unexpectedly with code $($serverProc.ExitCode)."
        }
        try {
            $resp = Invoke-RestMethod -Uri $healthUrl -Method Get -TimeoutSec 2
            if ($resp.status) {
                $ready = $true
                Write-Host "[OK] FastAPI ready (status=$($resp.status), model_ready=$($resp.model_ready), device=$($resp.device), classes=$($resp.classes_loaded))." -ForegroundColor Green
                break
            }
        } catch {
            Start-Sleep -Seconds 1
        }
    }

    if (-not $ready) {
        throw "Timed out after 60s waiting for $healthUrl to respond."
    }

    # 5. Start Cloudflare Tunnel
    if (-not [string]::IsNullOrWhiteSpace($NamedTunnel) -and -not $QuickTunnel) {
        Write-Host "Launching Named Cloudflare Tunnel '$NamedTunnel' -> http://127.0.0.1:$Port ..." -ForegroundColor Cyan
        & $cloudflaredCmd.Source tunnel run $NamedTunnel
    } else {
        Write-Host "Launching ephemeral Quick Tunnel -> http://127.0.0.1:$Port ..." -ForegroundColor Yellow
        Write-Host "Copy the generated https://*.trycloudflare.com URL into Vercel FASTAPI_BACKEND_URL." -ForegroundColor Yellow
        & $cloudflaredCmd.Source tunnel --url "http://127.0.0.1:$Port"
    }
}
finally {
    if ($serverProc -and -not $serverProc.HasExited) {
        Write-Host "`nStopping FastAPI inference server (PID $($serverProc.Id))..." -ForegroundColor Yellow
        Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
    }
    Pop-Location
}
