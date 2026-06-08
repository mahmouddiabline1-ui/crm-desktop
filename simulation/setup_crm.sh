#!/bin/bash
echo "========================================"
echo "  Setting up CRM Frontend in Simulation"
echo "========================================"
echo ""

echo "[1/3] Copying index.html..."
cp ../crm-frontend/index.html index.html 2>/dev/null
if [ -f index.html ]; then
    echo "✅ index.html copied"
else
    echo "❌ Failed to copy index.html"
fi

echo ""
echo "[2/3] Copying Bootstrap..."
cp -r ../bootstrap-4.4.1 bootstrap-4.4.1 2>/dev/null
if [ -d bootstrap-4.4.1 ]; then
    echo "✅ Bootstrap copied"
else
    echo "❌ Failed to copy Bootstrap"
fi

echo ""
echo "[3/3] Updating ML API URL to localhost:8000..."
python3 -c "with open('index.html', 'r', encoding='utf-8') as f: content = f.read(); content = content.replace('localhost:8001', 'localhost:8000'); open('index.html', 'w', encoding='utf-8').write(content)" 2>/dev/null
echo "✅ API URL updated"

echo ""
echo "========================================"
echo "  Setup Complete!"
echo "========================================"
echo ""
echo "Now you can:"
echo "  1. Start API: python3 app.py"
echo "  2. Open index.html in browser"
echo ""





