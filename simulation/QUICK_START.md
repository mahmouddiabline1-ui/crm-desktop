# 🚀 Quick Start - Local Simulation

## ✅ الحل السريع لمشكلة التثبيت على Windows

### المشكلة:
- `numpy 1.19.5` يحتاج Visual C++ Build Tools (معقد)
- الحل: استخدام إصدارات أحدث مع wheels جاهزة

### الطريقة السهلة:

```bash
cd simulation

# الطريقة 1: استخدام الملف البسيط
python -m pip install -r requirements_simple.txt

# أو الطريقة 2: تثبيت يدوي
python -m pip install fastapi uvicorn[standard] pydantic pandas numpy scikit-learn joblib

# ثم شغّل
python app.py
```

### أو استخدم:

```bash
install_simple.bat
```

ثم:

```bash
python app.py
```

---

## 🌐 بعد التشغيل:

- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- Test: افتح `test_api.html`

---

**ملاحظة:** النسخة المحلية تستخدم نماذج وهمية، لكنها تعمل تماماً للاختبار! ✅





