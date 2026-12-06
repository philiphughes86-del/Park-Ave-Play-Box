@echo off
cd /d "%~dp0"
echo Optional local Kokoro voice setup. Requires Python 3.11 or 3.12.
py -3.12 -m venv .voice-venv
if errorlevel 1 py -3.11 -m venv .voice-venv
if errorlevel 1 goto failed
".voice-venv\Scripts\python.exe" -m pip install kokoro-onnx
if errorlevel 1 goto failed
if not exist voice-models mkdir voice-models
if not exist voice-models\kokoro-v1.0.onnx (
curl.exe -fL --retry 2 -o voice-models\kokoro-v1.0.onnx.part https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.onnx
if errorlevel 1 goto failed
move /y voice-models\kokoro-v1.0.onnx.part voice-models\kokoro-v1.0.onnx
if errorlevel 1 goto failed
)
if not exist voice-models\voices-v1.0.bin (
curl.exe -fL --retry 2 -o voice-models\voices-v1.0.bin.part https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin
if errorlevel 1 goto failed
move /y voice-models\voices-v1.0.bin.part voice-models\voices-v1.0.bin
if errorlevel 1 goto failed
)
echo Setup complete. Restart Start Play Box.bat.
pause
exit /b 0
:failed
echo Voice setup failed. Play Box will still work using its existing browser voice.
pause
exit /b 1
