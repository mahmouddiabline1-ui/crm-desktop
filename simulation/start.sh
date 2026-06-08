#!/bin/bash
echo "========================================"
echo "  Sawaed CRM ML API - Local Simulation"
echo "========================================"
echo ""

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is not installed"
    exit 1
fi

echo "[1/3] Checking Python version..."
python3 --version

echo ""
echo "[2/3] Installing requirements..."
python3 -m pip install -r requirements.txt --quiet || python3 -m pip install -r requirements_simple.txt --quiet

echo ""
echo "[3/3] Starting API server..."
echo ""
echo "========================================"
echo "  API will run on: http://localhost:8000"
echo "  Docs available at: http://localhost:8000/docs"
echo "  Test page: test_api.html"
echo ""
echo "  Press CTRL+C to stop"
echo "========================================"
echo ""

python3 app.py

