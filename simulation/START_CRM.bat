@echo off
echo ========================================
echo   Sawaed CRM - Complete Local Setup
echo ========================================
echo.

REM Check if API is already running
netstat -ano | findstr ":8000" >nul 2>&1
if %errorlevel% == 0 (
    echo API is already running on port 8000
    echo.
    echo Open index.html in your browser now!
    echo.
    pause
    exit /b
)

echo Starting ML API...
echo.
echo ========================================
echo   API: http://localhost:8000
echo   Frontend: Open index.html in browser
echo   Docs: http://localhost:8000/docs
echo.
echo   Press CTRL+C to stop
echo ========================================
echo.

python app.py





