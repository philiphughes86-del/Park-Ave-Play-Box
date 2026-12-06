@echo off
cd /d "%~dp0"
start "Park Ave Play Box" powershell.exe -NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0Play Box Launcher.ps1"
