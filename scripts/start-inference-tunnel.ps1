<#
.SYNOPSIS
One-tap launcher for the local CropLens V2 FastAPI inference server (bound strictly to 127.0.0.1)
and Cloudflare Tunnel (Quick Tunnel by default, or Named Tunnel when configured).

.DESCRIPTION
Double-click `start-inference.bat` at the repo root or run this script directly:
1. Auto-discovers `cloudflared.exe` (or installs it via winget if missing).
2. Ensures root `.env` has `FASTAPI_API_KEY` and `CORS_ALLOWED_ORIGINS` configured.
3. Frees stale listeners on port 8000 and starts FastAPI (`server:app`) on `127.0.0.1:8000`.
4. Waits for `GET /api/health` readiness, then opens a Cloudflare Tunnel.
5. Copies the Quick Tunnel URL to the clipboard and optionally syncs Vercel `FASTAPI_BACKEND_URL`
   + triggers a fresh production deployment when `VERCEL_TOKEN` is present in `.env`.

.EXAMPLE
.\scripts\start-inference-tunnel.ps1

.EXAMPLE
.\scripts\start-inference-tunnel.ps1 -NamedTunnel croplens-api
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

function Resolve-CloudflaredExe {
    $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
    if ($cmd -and (Test-Path $cmd.Source)) {
        return $cmd.Source
    }
    $candidates = @(
        "$env:LOCALAPPDATA\Microsoft\WinGet\Links\cloudflared.exe",
        "$env:ProgramFiles\cloudflared\cloudflared.exe",
        "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe",
        "C:\Program Files (x86)\cloudflared\cloudflared.exe",
        "C:\Program Files\cloudflared\cloudflared.exe"
    ) | Where-Object { $_ -and (Test-Path $_) }
    return ($candidates | Select-Object -First 1)
}

function Read-DotEnvMap([string]$Path) {
    $map = [ordered]@{}
    if (-not (Test-Path $Path)) {
        return $map
    }
    foreach ($line in Get-Content -Path $Path -Encoding UTF8) {
        $trimmed = $line.Trim()
        if ([string]::IsNullOrWhiteSpace($trimmed) -or $trimmed.StartsWith("#")) {
            continue
        }
        $eqIdx = $trimmed.IndexOf("=")
        if ($eqIdx -gt 0) {
            $k = $trimmed.Substring(0, $eqIdx).Trim()
            $v = $trimmed.Substring($eqIdx + 1).Trim().Trim('"').Trim("'")
            $map[$k] = $v
        }
    }
    return $map
}

function Set-DotEnvKey([string]$Path, [string]$Key, [string]$Value) {
    $lines = @()
    if (Test-Path $Path) {
        $lines = @(Get-Content -Path $Path -Encoding UTF8)
    }
    $updated = $false
    $newLines = New-Object System.Collections.Generic.List[string]
    foreach ($line in $lines) {
        if ($line -match ("^\s*" + [regex]::Escape($Key) + "\s*=")) {
            $newLines.Add("$Key=$Value")
            $updated = $true
        } else {
            $newLines.Add($line)
        }
    }
    if (-not $updated) {
        $newLines.Add("$Key=$Value")
    }
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllLines($Path, $newLines, $utf8NoBom)
}

function New-HexSecret([int]$ByteLength = 32) {
    $bytes = New-Object byte[] $ByteLength
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    } finally {
        $rng.Dispose()
    }
    return -join ($bytes | ForEach-Object { $_.ToString("x2") })
}

function Sync-VercelFastApiUrl {
    param(
        [string]$TunnelUrl,
        [string]$Token,
        [string]$ProjectId,
        [string]$TeamId
    )
    try {
        $headers = @{
            Authorization  = "Bearer $Token"
            "Content-Type" = "application/json"
        }
        $teamQuery = if ($TeamId) { "teamId=$([uri]::EscapeDataString($TeamId))&" } else { "" }

        $envUri = "https://api.vercel.com/v10/projects/$ProjectId/env?${teamQuery}upsert=true"
        $envBody = @{
            key    = "FASTAPI_BACKEND_URL"
            value  = $TunnelUrl
            type   = "plain"
            target = @("production", "preview")
        } | ConvertTo-Json -Compress

        Invoke-RestMethod -Uri $envUri -Method Post -Headers $headers -Body $envBody -TimeoutSec 20 | Out-Null
        Write-Host "[OK] Updated Vercel FASTAPI_BACKEND_URL for project $ProjectId." -ForegroundColor Green

        $teamSuffix = if ($TeamId) { "?teamId=$([uri]::EscapeDataString($TeamId))" } else { "" }

        $projUri = "https://api.vercel.com/v9/projects/$ProjectId$teamSuffix"
        $proj = Invoke-RestMethod -Uri $projUri -Method Get -Headers $headers -TimeoutSec 20
        $repoId = $proj.link.repoId
        $branch = if ($proj.link.productionBranch) { $proj.link.productionBranch } else { "main" }
        $projName = if ($proj.name) { $proj.name } else { "croplens-v2" }

        if ($repoId) {
            $deployUri = "https://api.vercel.com/v13/deployments$teamSuffix"
            $deployBody = @{
                name      = $projName
                project   = $ProjectId
                target    = "production"
                gitSource = @{
                    type   = "github"
                    repoId = $repoId
                    ref    = $branch
                }
            } | ConvertTo-Json -Depth 4 -Compress

            $deploy = Invoke-RestMethod -Uri $deployUri -Method Post -Headers $headers -Body $deployBody -TimeoutSec 25
            Write-Host "[OK] Triggered Vercel production redeploy ($($deploy.id)) to pick up the new tunnel URL." -ForegroundColor Green
        } else {
            Write-Warning "Vercel project $ProjectId has no linked Git repoId; env var updated, trigger redeploy from Vercel Dashboard."
        }
    } catch {
        Write-Warning "Automatic Vercel sync failed: $($_.Exception.Message)"
    }
}

try {
    # 1. Auto-discover or install cloudflared.exe
    $cloudflaredExe = Resolve-CloudflaredExe
    if (-not $cloudflaredExe) {
        Write-Host "cloudflared not found. Attempting automatic installation via winget..." -ForegroundColor Yellow
        $wingetCmd = Get-Command winget -ErrorAction SilentlyContinue
        if ($wingetCmd) {
            & $wingetCmd.Source install --id Cloudflare.cloudflared --accept-package-agreements --accept-source-agreements --silent | Out-Host
            $cloudflaredExe = Resolve-CloudflaredExe
        }
    }
    if (-not $cloudflaredExe) {
        throw (
            "cloudflared is not installed or could not be found.`n" +
            "Install it via winget:  winget install --id Cloudflare.cloudflared`n" +
            "Or download from: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"
        )
    }
    Write-Host "[OK] Using cloudflared: $cloudflaredExe" -ForegroundColor Green

    # 2. Ensure root .env has FASTAPI_API_KEY and CORS_ALLOWED_ORIGINS
    $envPath = Join-Path $RepoRoot ".env"
    $envMap = Read-DotEnvMap $envPath

    $apiKey = if ($env:FASTAPI_API_KEY) { $env:FASTAPI_API_KEY.Trim() } elseif ($envMap.Contains("FASTAPI_API_KEY")) { $envMap["FASTAPI_API_KEY"] } else { "" }
    if ([string]::IsNullOrWhiteSpace($apiKey)) {
        $apiKey = New-HexSecret 32
        Set-DotEnvKey -Path $envPath -Key "FASTAPI_API_KEY" -Value $apiKey
        Write-Host "[OK] Generated new 64-char FASTAPI_API_KEY in .env (sync this to Vercel if new)." -ForegroundColor Yellow
    } else {
        Write-Host "[OK] FASTAPI_API_KEY detected; X-CropLens-Api-Key protection enabled." -ForegroundColor Green
    }
    $env:FASTAPI_API_KEY = $apiKey

    $corsOrigins = if ($env:CORS_ALLOWED_ORIGINS) { $env:CORS_ALLOWED_ORIGINS.Trim() } elseif ($envMap.Contains("CORS_ALLOWED_ORIGINS")) { $envMap["CORS_ALLOWED_ORIGINS"] } else { "" }
    if ([string]::IsNullOrWhiteSpace($corsOrigins)) {
        $corsOrigins = "https://croplens-v2.vercel.app,http://localhost:3000,http://127.0.0.1:3000"
        Set-DotEnvKey -Path $envPath -Key "CORS_ALLOWED_ORIGINS" -Value $corsOrigins
        Write-Host "[OK] Defaulted CORS_ALLOWED_ORIGINS in .env." -ForegroundColor Green
    }
    $env:CORS_ALLOWED_ORIGINS = $corsOrigins

    $effectiveNamedTunnel = if (-not [string]::IsNullOrWhiteSpace($NamedTunnel)) {
        $NamedTunnel.Trim()
    } elseif ($envMap.Contains("CLOUDFLARE_NAMED_TUNNEL")) {
        $envMap["CLOUDFLARE_NAMED_TUNNEL"]
    } else {
        ""
    }

    $vercelToken = if ($env:VERCEL_TOKEN) { $env:VERCEL_TOKEN.Trim() } elseif ($envMap.Contains("VERCEL_TOKEN")) { $envMap["VERCEL_TOKEN"] } else { "" }
    $vercelProjectId = if ($env:VERCEL_PROJECT_ID) { $env:VERCEL_PROJECT_ID.Trim() } elseif ($envMap.Contains("VERCEL_PROJECT_ID") -and $envMap["VERCEL_PROJECT_ID"]) { $envMap["VERCEL_PROJECT_ID"] } else { "prj_sjeouJkockjZBkN2KZnS0jACUxO6" }
    $vercelTeamId = if ($env:VERCEL_TEAM_ID) { $env:VERCEL_TEAM_ID.Trim() } elseif ($envMap.Contains("VERCEL_TEAM_ID") -and $envMap["VERCEL_TEAM_ID"]) { $envMap["VERCEL_TEAM_ID"] } else { "team_Xxau4w9owdwRmtJEcaLOXVwH" }

    # 3. Clean up any stale listener already holding port $Port
    $existingListeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if ($existingListeners) {
        $pidsToStop = $existingListeners.OwningProcess | Where-Object { $_ -gt 4 -and $_ -ne $PID } | Select-Object -Unique
        foreach ($stalePid in $pidsToStop) {
            Write-Host "Stopping existing process on port $Port (PID $stalePid)..." -ForegroundColor Yellow
            Stop-Process -Id $stalePid -Force -ErrorAction SilentlyContinue
        }
        $releaseDeadline = (Get-Date).AddSeconds(5)
        while ((Get-Date) -lt $releaseDeadline) {
            if (-not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) {
                break
            }
            Start-Sleep -Milliseconds 250
        }
    }

    # 4. Resolve Python launcher and start FastAPI bound strictly to 127.0.0.1
    if ($PythonExe -eq "py" -and -not (Get-Command py -ErrorAction SilentlyContinue)) {
        if (Get-Command python -ErrorAction SilentlyContinue) {
            $PythonExe = "python"
        } else {
            throw "Neither 'py' nor 'python' was found on PATH."
        }
    }

    Write-Host "Starting CropLens FastAPI inference server on http://127.0.0.1:$Port ..." -ForegroundColor Cyan
    $serverProc = Start-Process -FilePath $PythonExe `
        -ArgumentList "-m", "uvicorn", "server:app", "--host", "127.0.0.1", "--port", "$Port" `
        -WorkingDirectory $RepoRoot `
        -PassThru `
        -NoNewWindow

    # 5. Poll /api/health until model loads (up to 60s)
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
                Write-Host "[OK] FastAPI ready (status=$($resp.status), model_ready=$($resp.model_ready), verifier_ready=$($resp.verifier_ready), device=$($resp.device), classes=$($resp.classes_loaded))." -ForegroundColor Green
                break
            }
        } catch {
            Start-Sleep -Seconds 1
        }
    }

    if (-not $ready) {
        throw "Timed out after 60s waiting for $healthUrl to respond."
    }

    # 6. Start Cloudflare Tunnel
    if (-not [string]::IsNullOrWhiteSpace($effectiveNamedTunnel) -and -not $QuickTunnel) {
        Write-Host "Launching Named Cloudflare Tunnel '$effectiveNamedTunnel' -> http://127.0.0.1:$Port ..." -ForegroundColor Cyan
        Write-Host "Press Ctrl+C or close this window to stop inference." -ForegroundColor Gray
        & $cloudflaredExe tunnel run $effectiveNamedTunnel
    } else {
        Write-Host "Launching ephemeral Cloudflare Quick Tunnel -> http://127.0.0.1:$Port ..." -ForegroundColor Cyan
        Write-Host "Press Ctrl+C or close this window to stop inference." -ForegroundColor Gray

        $tunnelCaptured = $false
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            & $cloudflaredExe tunnel --url "http://127.0.0.1:$Port" 2>&1 | ForEach-Object {
                $line = $_.ToString()
                Write-Host $line
                if (-not $tunnelCaptured -and $line -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
                    $tunnelCaptured = $true
                    $tunnelUrl = $Matches[0]
                    $copiedNote = ""
                    try {
                        Set-Clipboard -Value $tunnelUrl
                        $copiedNote = " (copied to clipboard!)"
                    } catch {
                        $copiedNote = ""
                    }

                    Write-Host ""
                    Write-Host "======================================================================" -ForegroundColor Green
                    Write-Host "  QUICK TUNNEL LIVE: $tunnelUrl$copiedNote" -ForegroundColor Green
                    Write-Host "======================================================================" -ForegroundColor Green

                    if (-not [string]::IsNullOrWhiteSpace($vercelToken)) {
                        Sync-VercelFastApiUrl -TunnelUrl $tunnelUrl -Token $vercelToken -ProjectId $vercelProjectId -TeamId $vercelTeamId
                    } else {
                        Write-Host "  Next: paste this URL into Vercel FASTAPI_BACKEND_URL & redeploy" -ForegroundColor Yellow
                        Write-Host "  (Tip: add VERCEL_TOKEN=... to .env to auto-sync & redeploy on launch.)" -ForegroundColor Gray
                    }
                    Write-Host ""
                }
            }
        } finally {
            $ErrorActionPreference = $prevEap
        }
    }
}
finally {
    if ($serverProc -and -not $serverProc.HasExited) {
        Write-Host "`nStopping FastAPI inference server (PID $($serverProc.Id))..." -ForegroundColor Yellow
        Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
    }
    Pop-Location
}
