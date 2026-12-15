@echo off
cd /d "%~dp0"
echo Optional Chatterbox Turbo prototype. Kokoro is unchanged.
echo Requires Python 3.11 and several GB of disk space.
py -3.11 --version >nul 2>nul
if errorlevel 1 (
  echo Python 3.11 is not installed. Run py install 3.11 in Command Prompt, then retry.
  goto failed
)
py -3.11 -m venv .chatterbox-venv
if errorlevel 1 goto failed
".chatterbox-venv\Scripts\python.exe" -m pip install chatterbox-tts==0.1.7
if errorlevel 1 goto failed
set "PLAYBOX_CHATTERBOX_CACHE=chatterbox-models"
if exist "voice\chatterbox-models\" set "PLAYBOX_CHATTERBOX_CACHE=voice\chatterbox-models"
if not exist "%PLAYBOX_CHATTERBOX_CACHE%" mkdir "%PLAYBOX_CHATTERBOX_CACHE%"
set "HF_HOME=%CD%\%PLAYBOX_CHATTERBOX_CACHE%"
set "HF_HUB_OFFLINE="
set "TRANSFORMERS_OFFLINE="
".chatterbox-venv\Scripts\python.exe" chatterbox-worker.py --setup
if errorlevel 1 goto failed
set "HF_HUB_OFFLINE=1"
set "TRANSFORMERS_OFFLINE=1"
".chatterbox-venv\Scripts\python.exe" chatterbox-worker.py --setup
if errorlevel 1 goto failed
echo OK>"%PLAYBOX_CHATTERBOX_CACHE%\ready.txt"
echo Setup complete. Restart Play Box and open http://localhost:8080/admin/voices
pause
exit /b 0
:failed
echo Chatterbox setup incomplete. Your existing Kokoro voice still works.
pause
exit /b 1
