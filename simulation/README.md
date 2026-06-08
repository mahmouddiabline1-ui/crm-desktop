# 🚀 Sawaed CRM ML API - Local Simulation

محاكاة محلية للـ API للاختبار بدون سيرفر.

## 📋 المميزات

- ✅ API كامل يعمل محلياً
- ✅ نماذج وهمية للاختبار (أو استخدام النماذج الحقيقية إن وجدت)
- ✅ واجهة اختبار HTML
- ✅ وثائق API تلقائية
- ✅ لا يحتاج سيرفر - يعمل على localhost

## 🚀 التشغيل السريع

### Windows:
```bash
start.bat
```

### Linux/Mac:
```bash
chmod +x start.sh
./start.sh
```

### يدوياً:
```bash
# تثبيت المكتبات
pip install -r requirements.txt

# تشغيل API
python app.py
```

## 🌐 الروابط بعد التشغيل

- **API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/api/health
- **Test Page:** افتح `test_api.html` في المتصفح

## 📝 API Endpoints

### 1. Health Check
```
GET /api/health
```

### 2. Lead Scoring
```
POST /api/lead-scoring
Body: {
  "lead": {
    "name": "Ahmed Ali",
    "source": "Website",
    "agent": "Agent1",
    "budget": 5000,
    "tags": ["VIP", "Interested"]
  }
}
```

### 3. Sales Forecast
```
POST /api/sales-forecast
Body: {
  "start_date": "2025-11-01",
  "end_date": "2025-11-30",
  "avg_transactions": 5
}
```

### 4. Customer Segmentation
```
POST /api/customer-segment
Body: {
  "customer": {
    "recency": 30,
    "frequency": 5,
    "monetary": 10000,
    "lead_count": 3,
    "avg_budget": 5000
  }
}
```

## 🧪 اختبار API

1. شغّل API: `python app.py`
2. افتح `test_api.html` في المتصفح
3. جرب الـ Endpoints المختلفة

## 📦 الملفات

- `app.py` - التطبيق الرئيسي
- `test_api.html` - صفحة اختبار واجهة المستخدم
- `requirements.txt` - المكتبات المطلوبة
- `start.bat` - سكربت تشغيل Windows
- `start.sh` - سكربت تشغيل Linux/Mac

## ⚙️ الإعدادات

التطبيق يحاول تحميل النماذج الحقيقية من:
```
../hostinger-ready/Lead_scoring/
```

إذا لم يجدها، يستخدم نماذج وهمية للاختبار.

## 🔧 استكشاف الأخطاء

### Port 8000 مستخدم:
غيّر البورت في `app.py`:
```python
uvicorn.run("app:app", host="0.0.0.0", port=8001)
```

### مشكلة في المكتبات:
```bash
pip install --upgrade -r requirements.txt
```

## 📚 الوثائق الكاملة

افتح http://localhost:8000/docs بعد التشغيل للحصول على وثائق تفاعلية كاملة.





