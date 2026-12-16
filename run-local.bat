@echo off
setlocal
title CraveFlow Local Launcher
cd /d "%~dp0"

echo ============================================
echo   CraveFlow - Starting Local Environment
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Please install Node.js LTS from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm is not available in PATH.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
) else (
  echo [1/3] Dependencies found in node_modules.
)

if not exist ".env.local" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env.local" >nul
    echo [2/3] Created .env.local from .env.example.
  )
) else (
  echo [2/3] Using existing .env.local configuration.
)

echo [3/3] Starting CraveFlow server on http://localhost:3000 ...
echo       Press Ctrl+C in this window to stop the server.
echo.

start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"
call npm run dev
endlocal
