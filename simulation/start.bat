@echo off
echo ========================================
echo   Sawaed CRM ML API - Local Simulation
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python is not installed or not in PATH
    echo Please install Python 3.6+ from https://www.python.org/
    pause
    exit /b 1
)

echo [1/3] Checking Python version...
python --version

echo.
echo [2/3] Installing requirements...
echo    (Using pre-built packages for Windows compatibility)
python -m pip install -r requirements_simple.txt --quiet

echo.
echo [3/3] Starting API server...
echo.
echo ========================================
echo   API will run on: http://localhost:8000
echo   Docs available at: http://localhost:8000/docs
echo   Test page: test_api.html
echo.
echo   Press CTRL+C to stop
echo ========================================
echo.

python app.py

pause

