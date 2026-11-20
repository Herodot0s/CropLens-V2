@echo off
setlocal
title CropLens V2 - RTX 3070 Inference Server & Cloudflare Tunnel
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-inference-tunnel.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"
if not "%EXIT_CODE%"=="0" (
  echo.
  echo [ERROR] Inference launcher exited with code %EXIT_CODE%.
  pause
)
exit /b %EXIT_CODE%
