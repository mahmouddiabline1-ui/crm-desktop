@echo off
echo ========================================
echo   Sawaed CRM - Complete Local Setup
echo ========================================
echo.

REM Check if files exist
if not exist index.html (
    echo Setting up CRM frontend...
    call setup_crm.bat
)

echo.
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





