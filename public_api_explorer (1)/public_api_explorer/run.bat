@echo off
cd /d "%~dp0"
echo Starting API Pulse at http://localhost:5500
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 5500
) else (
  where py >nul 2>nul
  if %errorlevel%==0 (
    py -m http.server 5500
  ) else (
    echo Python 3 was not found. Install Python or use VS Code Live Server.
    pause
  )
)
