# 🔧 Build & Start Commands للـ Render

## 🎯 الأوامر الصحيحة لوضعها في Render Dashboard

---

## ⚡ للـ FastAPI (موصى به):

### Build Command:
```bash
pip install -r requirements_fastapi.txt
```

### Start Command:
```bash
uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT
```

**أو بشكل أكثر تفصيلاً (للاستقرار):**
```bash
uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT --workers 1 --timeout 120
```

---

## 🐍 للـ Flask:

### Build Command:
```bash
pip install -r requirements.txt
```

### Start Command:
```bash
gunicorn app:app --host 0.0.0.0 --port $PORT --workers 1 --timeout 120
```

**شرح المعاملات:**
- `--host 0.0.0.0`: للسماح بالوصول من أي عنوان IP
- `--port $PORT`: استخدام PORT من Render environment variable
- `--workers 1`: استخدام worker واحد فقط (مهم للخطة المجانية لتقليل استهلاك RAM)
- `--timeout 120`: زيادة timeout إلى 120 ثانية (مهم لتحميل النماذج)

---

## 📋 خطوات الإعداد في Render:

### 1️⃣ افتح Render Dashboard
1. سجل الدخول على [render.com](https://render.com)
2. اختر Web Service الخاص بك
3. اضغط على **Settings**

### 2️⃣ Build & Deploy Settings

#### للـ FastAPI:
- **Build Command**: 
  ```
  pip install -r requirements_fastapi.txt
  ```
- **Start Command**: 
  ```
  uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT
  ```

#### للـ Flask:
- **Build Command**: 
  ```
  pip install -r requirements.txt
  ```
- **Start Command**: 
  ```
  gunicorn app:app --host 0.0.0.0 --port $PORT --workers 1 --timeout 120
  ```

### 3️⃣ Environment Settings (اختياري)

إذا احتجت متغيرات بيئة:
- **LOG_LEVEL**: `INFO`
- **PYTHONUNBUFFERED**: `1` (للـ logs في Render)

---

## 🔍 Health Check Path:

في تبويب **Settings** → **Health Check**:
- **Path**: `/api/health`
- هذا يساعد Render في معرفة متى يكون السيرفر جاهزاً

---

## ⚠️ ملاحظات مهمة:

### 1. استخدام $PORT:
- ✅ **صحيح**: `--port $PORT`
- ❌ **خطأ**: `--port 5000` (لا تستخدم رقم ثابت!)

### 2. Workers للخطة المجانية:
- ✅ استخدم `--workers 1` (لـ Flask)
- هذا يقلل استهلاك RAM (مهم لأن لدينا 512MB فقط)

### 3. Timeout:
- ✅ استخدم `--timeout 120` (لـ Flask)
- هذا يعطي وقت كافي لتحميل النماذج (10-15 ثانية)

---

## 📊 مقارنة سريعة:

| الميزة | FastAPI | Flask |
|--------|---------|-------|
| **Build Command** | `pip install -r requirements_fastapi.txt` | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT` | `gunicorn app:app --host 0.0.0.0 --port $PORT --workers 1 --timeout 120` |
| **API Docs** | ✅ `/docs` تلقائياً | ❌ يحتاج إعداد يدوي |
| **الأداء** | ⭐⭐⭐⭐⭐ أفضل | ⭐⭐⭐⭐ جيد |
| **البساطة** | ⭐⭐⭐⭐⭐ أسهل | ⭐⭐⭐⭐ سهل |

---

## ✅ التوصية:

**استخدم FastAPI!** ✅

**الأسباب:**
- ✅ أسهل في الإعداد
- ✅ أداء أفضل
- ✅ واجهة `/docs` تفاعلية للاختبار
- ✅ كود أنظف

**الأوامر الموصى بها:**
```
Build Command: pip install -r requirements_fastapi.txt
Start Command: uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT
```

---

## 🔄 نسخ سريع:

### FastAPI (انسخ هذا):
```bash
# Build Command
pip install -r requirements_fastapi.txt

# Start Command
uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT
```

### Flask (انسخ هذا):
```bash
# Build Command
pip install -r requirements.txt

# Start Command
gunicorn app:app --host 0.0.0.0 --port $PORT --workers 1 --timeout 120
```

---

🎉 **انسخ الأوامر وضعهما في Render Dashboard!**




