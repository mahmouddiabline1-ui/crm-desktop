@echo off
echo ========================================
echo   Installing Dependencies (Simple)
echo ========================================
echo.

REM Install packages that work on Windows without compilation
echo [1/4] Installing FastAPI...
python -m pip install fastapi uvicorn[standard] --quiet

echo [2/4] Installing Pydantic...
python -m pip install pydantic --quiet

echo [3/4] Installing NumPy and Pandas (pre-built wheels)...
python -m pip install numpy pandas --quiet

echo [4/4] Installing scikit-learn and joblib...
python -m pip install scikit-learn joblib --quiet

echo.
echo ========================================
echo   Installation Complete!
echo ========================================
echo.
echo Now run: python app.py
echo.

pause





