@echo off
rem Double-click to set up and start the app. The first run takes longer.
cd /d "%~dp0"

if exist ".venv\Scripts\python.exe" goto install

set "PY="
py -3 -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1 && set "PY=py -3"
if not defined PY python -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1 && set "PY=python"
if not defined PY "%USERPROFILE%\miniconda3\python.exe" -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1 && set PY="%USERPROFILE%\miniconda3\python.exe"
if not defined PY (
    echo Python 3.10 or newer was not found. Install it from https://www.python.org/downloads/
    pause
    exit /b 1
)
echo Creating the virtual environment...
%PY% -m venv .venv || goto failed

:install
echo Installing packages...
".venv\Scripts\python.exe" -m pip install --quiet --disable-pip-version-check -e ".[dev]" || goto failed
echo Getting the sea level data. On a slow connection this can take a while the first time...
".venv\Scripts\python.exe" -m permanence_curve.cli download
echo Building the curves...
".venv\Scripts\python.exe" -m permanence_curve.cli build || goto failed
start "" cmd /c "timeout /t 4 >nul & start http://127.0.0.1:8000"
".venv\Scripts\python.exe" -m permanence_curve.cli serve
pause
exit /b 0

:failed
echo.
echo Something went wrong. Copy the message above and share it.
pause
exit /b 1
