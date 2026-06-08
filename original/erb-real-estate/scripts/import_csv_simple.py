"""
سكريبت مبسط لاستيراد البيانات من CSV إلى قاعدة البيانات
يستخدم Drizzle ORM مباشرة
"""
import os
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

try:
    from server.db import getDb, createLead, createProject, createUnit, createSale
    from drizzle.schema import leads, projects, units, sales, developers
    from drizzle.orm import drizzle
    import csv
    from datetime import datetime
except ImportError as e:
    print(f"❌ خطأ في استيراد المكتبات: {e}")
    print("تأكد من أنك في المجلد الصحيح وأن قاعدة البيانات متصلة")
    sys.exit(1)

def map_status(status):
    """Map Arabic status to enum"""
    status_map = {
        "جديد": "new",
        "new": "new",
        "تم التواصل": "contacted",
        "contacted": "contacted",
        "مهتم": "qualified",
        "qualified": "qualified",
        "مؤهل": "qualified",
        "تفاوض": "negotiating",
        "negotiating": "negotiating",
        "مكتمل": "won",
        "won": "won",
        "خسارة": "lost",
        "lost": "lost",
    }
    return status_map.get(status, "new")

async def import_leads_from_csv(csv_path, limit=500):
    """Import leads from CSV file"""
    print(f"📥 استيراد العملاء من {csv_path}...")
    
    if not os.path.exists(csv_path):
        print(f"⚠️  الملف غير موجود: {csv_path}")
        return
    
    db = await getDb()
    if not db:
        print("❌ لا يمكن الاتصال بقاعدة البيانات")
        return
    
    imported = 0
    skipped = 0
    
    try:
        with open(csv_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for i, row in enumerate(reader):
                if i >= limit:
                    break
                
                try:
                    # Skip if phone is 0 or empty
                    if not row.get('phone') or row['phone'] == '0' or row['phone'].strip() == '':
                        skipped += 1
                        continue
                    
                    await db.insert(leads).values({
                        "name": row.get('name', 'غير محدد'),
                        "phone": row.get('phone', ''),
                        "email": row.get('email') or None,
                        "source": row.get('source', 'Kaggle Dataset'),
                        "status": map_status(row.get('status', 'new')),
                        "budget": int(float(row['budget'])) if row.get('budget') and row['budget'].replace('.', '').isdigit() else None,
                        "notes": row.get('notes') or None,
                        "interestedIn": row.get('notes') or None,
                        "createdAt": datetime.strptime(row['createdAt'], '%Y-%m-%d') if row.get('createdAt') else datetime.now(),
                        "updatedAt": datetime.now(),
                    }).onDuplicateKeyUpdate({
                        set: {
                            "name": row.get('name', 'غير محدد'),
                            "phone": row.get('phone', ''),
                        }
                    })
                    
                    imported += 1
                    if imported % 100 == 0:
                        print(f"   ✅ تم استيراد {imported} عميل...")
                        
                except Exception as e:
                    print(f"   ⚠️  خطأ في عميل {row.get('name', 'unknown')}: {e}")
                    skipped += 1
                    continue
        
        print(f"✅ تم استيراد {imported} عميل")
        if skipped > 0:
            print(f"⚠️  تم تخطي {skipped} عميل")
            
    except Exception as e:
        print(f"❌ خطأ: {e}")

async def main():
    print("🚀 بدء استيراد البيانات...")
    print("=" * 50)
    
    base_dir = Path(__file__).parent.parent
    csv_dir = base_dir.parent / "Elzoboon-CRM" / "data"
    
    if not csv_dir.exists():
        print(f"❌ مجلد {csv_dir} غير موجود")
        return
    
    # Import leads
    leads_csv = csv_dir / "leads.csv"
    await import_leads_from_csv(leads_csv, limit=500)
    
    print("=" * 50)
    print("✅ اكتمل الاستيراد!")

if __name__ == "__main__":
    import asyncio
    asyncio.run(main())



