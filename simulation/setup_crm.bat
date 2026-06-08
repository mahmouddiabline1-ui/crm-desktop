@echo off
echo ========================================
echo   Setting up CRM Frontend in Simulation
echo ========================================
echo.

echo [1/3] Copying index.html...
copy ..\crm-frontend\index.html index.html >nul 2>&1
if exist index.html (
    echo ✅ index.html copied
) else (
    echo ❌ Failed to copy index.html
)

echo.
echo [2/3] Copying Bootstrap...
xcopy /E /I /Y ..\bootstrap-4.4.1 bootstrap-4.4.1 >nul 2>&1
if exist bootstrap-4.4.1 (
    echo ✅ Bootstrap copied
) else (
    echo ❌ Failed to copy Bootstrap
)

echo.
echo [3/3] Updating ML API URL to localhost:8000...
python -c "with open('index.html', 'r', encoding='utf-8') as f: content = f.read(); content = content.replace('localhost:8001', 'localhost:8000'); open('index.html', 'w', encoding='utf-8').write(content)"
echo ✅ API URL updated

echo.
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo Now you can:
echo   1. Start API: python app.py
echo   2. Open index.html in browser
echo.

pause





