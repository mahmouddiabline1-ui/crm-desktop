# 🚀 Sawaed CRM - Local Simulation Complete

مشروع CRM كامل للاختبار المحلي بدون سيرفر.

## 📋 المكونات

1. **Backend API** (`app.py`) - FastAPI مع نماذج وهمية
2. **Frontend** (`index.html`) - واجهة CRM كاملة
3. **Bootstrap** - للتصميم

## 🚀 التشغيل السريع

### Windows:
```bash
cd simulation

# المرة الأولى: إعداد الملفات
setup_crm.bat

# ثم شغّل
python app.py
```

أو دفعة واحدة:
```bash
START_COMPLETE.bat
```

### Linux/Mac:
```bash
cd simulation
chmod +x setup_crm.sh START_COMPLETE.sh
./setup_crm.sh
./START_COMPLETE.sh
```

## 📝 الخطوات

### 1. إعداد الملفات (مرة واحدة):
```bash
setup_crm.bat
```

هذا سيقوم بـ:
- ✅ نسخ `index.html` من `crm-frontend/`
- ✅ نسخ Bootstrap
- ✅ تحديث رابط ML API إلى `localhost:8000`

### 2. تثبيت المكتبات:
```bash
install_simple.bat
```

### 3. تشغيل API:
```bash
python app.py
```

### 4. فتح Frontend:
افتح `index.html` في المتصفح (Double-click أو right-click → Open with browser)

## 🌐 الروابط

- **API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs
- **API Health:** http://localhost:8000/api/health
- **Frontend:** افتح `index.html` مباشرة

## ⚙️ ملاحظات

1. **ML API:** يعمل على `localhost:8000` (محدث تلقائياً)
2. **النماذج:** وهمية للاختبار (تعمل تماماً)
3. **البيانات:** تستخدم demoData من الملف نفسه

## 🔧 استكشاف الأخطاء

### Bootstrap لا يعمل:
- تأكد أن `bootstrap-4.4.1/` موجود في `simulation/`
- أو غيّر المسار في `index.html` إلى CDN

### API لا يعمل:
```bash
python app.py
# تحقق من http://localhost:8000/api/health
```

---

**الآن لديك CRM كامل يعمل محلياً!** ✅





