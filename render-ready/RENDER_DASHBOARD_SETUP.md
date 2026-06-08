# 📝 إعداد Render Dashboard - خطوة بخطوة

## 🎯 ما الذي تكتبه في كل حقل:

---

### 1️⃣ **Name** (اسم الخدمة):
```
crm-ml-api
```
أو أي اسم تفضله (مثل: `ml-api`, `crm-ai-service`)

---

### 2️⃣ **Project** (اختياري):
```
My project
```
أو اتركه كما هو (اختياري)

---

### 3️⃣ **Environment**:
```
Production
```
✅ اتركه كما هو

---

### 4️⃣ **Language**:
```
Python 3
```
✅ اتركه كما هو (صحيح)

---

### 5️⃣ **Branch**:
```
main
```
✅ اتركه كما هو (إذا كنت تستخدم main branch)

---

### 6️⃣ **Region**:
```
Oregon (US West)
```
أو اختر الأقرب لك:
- `Oregon (US West)` - الأقرب للمنطقة العربية عادة
- `Singapore (Asia Pacific)` - جيد أيضاً

---

### 7️⃣ **Root Directory** (اختياري):
```
(اتركه فارغاً)
```
✅ اتركه فارغاً - الملفات في جذر المستودع

---

### 8️⃣ **Build Command** (مهم! ⚠️):

**للـ FastAPI (موصى به):**
```bash
pip install -r requirements_fastapi.txt
```

**للـ Flask:**
```bash
pip install -r requirements.txt
```

⚠️ **مهم:** Render اكتشف Flask تلقائياً ووضع `requirements.txt` - **غيّره** إذا كنت تريد FastAPI!

---

### 9️⃣ **Start Command** (مهم جداً! ⚠️):

**للـ FastAPI (موصى به):**
```bash
uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT
```

**للـ Flask:**
```bash
gunicorn app:app --host 0.0.0.0 --port $PORT --workers 1 --timeout 120
```

⚠️ **مهم:** Render وضع `gunicorn app:app` - **غيّره** إذا كنت تريد FastAPI!

---

### 🔟 **Instance Type**:
```
Free
```
✅ اختر **Free** للبداية (512 MB RAM كافية تماماً)

---

### 1️⃣1️⃣ **Environment Variables** (اختياري):

لا تحتاج متغيرات إضافية حالياً، لكن يمكنك إضافة:
- `PYTHONUNBUFFERED`: `1` (لتفعيل Logs)

---

### 1️⃣2️⃣ **Health Check Path** (في Advanced):

بعد النشر، اذهب إلى **Settings** → **Health Check**:
```
/api/health
```

---

## ✅ القيم النهائية الموصى بها (FastAPI):

```
Name: crm-ml-api
Environment: Production
Language: Python 3
Branch: main
Region: Oregon (US West)
Root Directory: (فارغ)
Build Command: pip install -r requirements_fastapi.txt
Start Command: uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT
Instance Type: Free
```

---

## ⚠️ ملاحظات مهمة:

1. **Render اكتشف Flask تلقائياً** - لكن نحن نريد FastAPI، لذلك:
   - ✅ **غيّر Build Command** إلى `requirements_fastapi.txt`
   - ✅ **غيّر Start Command** إلى `uvicorn app_fastapi:app...`

2. **استخدم $PORT** - لا تستخدم رقم ثابت!

3. **بعد النشر** - اذهب إلى Settings → Health Check:
   - Path: `/api/health`

---

## 📋 نسخ سريع:

### للـ FastAPI (انسخ هذا):
```
Build Command: pip install -r requirements_fastapi.txt
Start Command: uvicorn app_fastapi:app --host 0.0.0.0 --port $PORT
```

### للـ Flask (انسخ هذا):
```
Build Command: pip install -r requirements.txt
Start Command: gunicorn app:app --host 0.0.0.0 --port $PORT --workers 1 --timeout 120
```

---

🎯 **انسخ الأوامر وضعهما في Render، ثم اضغط "Create Web Service"!**




