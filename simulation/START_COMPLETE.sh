#!/bin/bash
echo "========================================"
echo "  Sawaed CRM - Complete Local Setup"
echo "========================================"
echo ""

# Check if files exist
if [ ! -f index.html ]; then
    echo "Setting up CRM frontend..."
    chmod +x setup_crm.sh
    ./setup_crm.sh
fi

echo ""
echo "Starting ML API..."
echo ""
echo "========================================"
echo "  API: http://localhost:8000"
echo "  Frontend: Open index.html in browser"
echo "  Docs: http://localhost:8000/docs"
echo ""
echo "  Press CTRL+C to stop"
echo "========================================"
echo ""

python3 app.py





