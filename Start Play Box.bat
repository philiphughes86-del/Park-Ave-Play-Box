@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22 LTS or newer from https://nodejs.org/ first.
  pause
  exit /b 1
)
echo Starting Park Ave Play Box on your home network...
start "" "http://localhost:8080"
node server.js
pause
