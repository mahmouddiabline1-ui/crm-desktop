"""
سكريبت لاستيراد البيانات من ملفات CSV إلى قاعدة البيانات
"""
import os
import sys
import csv
from datetime import datetime
from pathlib import Path

# Try to import mysql connector
try:
    import mysql.connector
    HAS_MYSQL = True
except ImportError:
    try:
        import pymysql
        HAS_MYSQL = True
        mysql = pymysql
    except ImportError:
        HAS_MYSQL = False
        print("⚠️  mysql-connector-python أو pymysql غير مثبت")
        print("   قم بتثبيته باستخدام: pip install mysql-connector-python")
        print("   أو: pip install pymysql")

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# Load environment variables
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    print("❌ DATABASE_URL not found in environment variables")
    sys.exit(1)

# Parse DATABASE_URL (format: mysql://user:password@host:port/database)
# Or use mysql://user:password@host:port/database
def parse_database_url(url):
    """Parse DATABASE_URL to connection parameters"""
    if url.startswith("mysql://"):
        url = url.replace("mysql://", "")
    elif url.startswith("mysql2://"):
        url = url.replace("mysql2://", "")
    
    parts = url.split("@")
    if len(parts) != 2:
        raise ValueError("Invalid DATABASE_URL format")
    
    user_pass = parts[0].split(":")
    host_db = parts[1].split("/")
    
    if len(host_db) < 2:
        raise ValueError("Invalid DATABASE_URL format - missing database name")
    
    host_port = host_db[0].split(":")
    host = host_port[0]
    port = int(host_port[1]) if len(host_port) > 1 else 3306
    database = host_db[1]
    
    user = user_pass[0]
    password = user_pass[1] if len(user_pass) > 1 else ""
    
    return {
        "host": host,
        "port": port,
        "user": user,
        "password": password,
        "database": database,
    }

try:
    db_config = parse_database_url(DATABASE_URL)
except Exception as e:
    print(f"❌ Error parsing DATABASE_URL: {e}")
    print("Using default connection parameters...")
    db_config = {
        "host": "localhost",
        "port": 3306,
        "user": "root",
        "password": "",
        "database": "crm",
    }

def get_db_connection():
    """Get database connection"""
    if not HAS_MYSQL:
        print("❌ MySQL connector not available")
        return None
    
    try:
        if 'mysql.connector' in sys.modules:
            conn = mysql.connector.connect(**db_config)
        else:
            conn = pymysql.connect(**db_config)
        return conn
    except Exception as e:
        print(f"❌ Error connecting to database: {e}")
        print(f"   Config: {db_config}")
        return None

def map_status_to_enum(status):
    """Map Arabic status to enum value"""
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

def import_leads(conn, csv_path, limit=1000):
    """Import leads from CSV"""
    print(f"📥 استيراد العملاء من {csv_path}...")
    
    if not os.path.exists(csv_path):
        print(f"⚠️  الملف {csv_path} غير موجود")
        return
    
    cursor = conn.cursor()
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
                    
                    name = row.get('name', 'غير محدد')
                    phone = row.get('phone', '')
                    email = row.get('email') or None
                    source = row.get('source', 'غير محدد')
                    status = map_status_to_enum(row.get('status', 'new'))
                    budget = int(row['budget']) if row.get('budget') and row['budget'].isdigit() else None
                    notes = row.get('notes') or None
                    created_at = datetime.strptime(row['createdAt'], '%Y-%m-%d') if row.get('createdAt') else datetime.now()
                    
                    cursor.execute("""
                        INSERT INTO leads (name, phone, email, source, status, budget, notes, interestedIn, createdAt, updatedAt)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON DUPLICATE KEY UPDATE
                            name = VALUES(name),
                            phone = VALUES(phone),
                            email = VALUES(email),
                            source = VALUES(source),
                            status = VALUES(status)
                    """, (name, phone, email, source, status, budget, notes, notes, created_at, datetime.now()))
                    
                    imported += 1
                    if imported % 100 == 0:
                        print(f"   تم استيراد {imported} عميل...")
                        conn.commit()
                        
                except Exception as e:
                    print(f"   خطأ في استيراد عميل {row.get('name', 'unknown')}: {e}")
                    skipped += 1
                    continue
        
        conn.commit()
        print(f"✅ تم استيراد {imported} عميل")
        if skipped > 0:
            print(f"⚠️  تم تخطي {skipped} عميل")
            
    except Exception as e:
        print(f"❌ خطأ في قراءة الملف: {e}")
    finally:
        cursor.close()

def import_properties(conn, csv_path, limit=500):
    """Import properties from CSV"""
    print(f"📥 استيراد العقارات من {csv_path}...")
    
    if not os.path.exists(csv_path):
        print(f"⚠️  الملف {csv_path} غير موجود")
        return
    
    cursor = conn.cursor()
    imported = 0
    skipped = 0
    
    try:
        # Get or create default developer
        cursor.execute("SELECT id FROM developers LIMIT 1")
        result = cursor.fetchone()
        if result:
            default_developer_id = result[0]
        else:
            cursor.execute("""
                INSERT INTO developers (nameAr, nameEn, status, createdAt, updatedAt)
                VALUES (%s, %s, %s, %s, %s)
            """, ("مطور افتراضي", "Default Developer", "active", datetime.now(), datetime.now()))
            conn.commit()
            default_developer_id = cursor.lastrowid
        
        with open(csv_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for i, row in enumerate(reader):
                if i >= limit:
                    break
                
                try:
                    if not row.get('title') or not row.get('price'):
                        skipped += 1
                        continue
                    
                    # Create or find project
                    project_name = row.get('project') or row.get('district') or 'مشروع غير محدد'
                    cursor.execute("SELECT id FROM projects WHERE nameAr = %s LIMIT 1", (project_name,))
                    project_result = cursor.fetchone()
                    
                    if project_result:
                        project_id = project_result[0]
                    else:
                        cursor.execute("""
                            INSERT INTO projects (developerId, nameAr, nameEn, description, location, city, district, 
                                                  totalUnits, availableUnits, startingPrice, status, createdAt, updatedAt)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """, (
                            default_developer_id, project_name, project_name, row.get('title', ''),
                            f"{row.get('city', '')} - {row.get('district', '')}", 
                            row.get('city', 'غير محدد'), row.get('district', ''),
                            1, 1, int(row.get('price', 0)) if row.get('price') else 0,
                            'completed', datetime.now(), datetime.now()
                        ))
                        conn.commit()
                        project_id = cursor.lastrowid
                    
                    # Create unit
                    unit_type = 'apartment'
                    if row.get('type') == '0':
                        unit_type = 'apartment'
                    elif row.get('type') == '1':
                        unit_type = 'villa'
                    
                    unit_status = 'available' if row.get('status') == 'متاح' else 'sold'
                    
                    cursor.execute("""
                        INSERT INTO units (projectId, unitNumber, type, bedrooms, bathrooms, area, price, floor, status, createdAt, updatedAt)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON DUPLICATE KEY UPDATE
                            price = VALUES(price),
                            status = VALUES(status)
                    """, (
                        project_id, f"UNIT-{row.get('id', imported)}", unit_type,
                        int(row.get('beds', 0)) if row.get('beds') else 0,
                        int(row.get('baths', 0)) if row.get('baths') else 0,
                        int(row.get('area', 0)) if row.get('area') else 0,
                        int(row.get('price', 0)) if row.get('price') else 0,
                        int(row.get('floor', 0)) if row.get('floor') and row['floor'].isdigit() else None,
                        unit_status,
                        datetime.strptime(row['createdAt'], '%Y-%m-%d') if row.get('createdAt') else datetime.now(),
                        datetime.now()
                    ))
                    
                    imported += 1
                    if imported % 50 == 0:
                        print(f"   تم استيراد {imported} عقار...")
                        conn.commit()
                        
                except Exception as e:
                    print(f"   خطأ في استيراد عقار {row.get('title', 'unknown')}: {e}")
                    skipped += 1
                    continue
        
        conn.commit()
        print(f"✅ تم استيراد {imported} عقار")
        if skipped > 0:
            print(f"⚠️  تم تخطي {skipped} عقار")
            
    except Exception as e:
        print(f"❌ خطأ في قراءة الملف: {e}")
    finally:
        cursor.close()

def import_sales(conn, csv_path, limit=200):
    """Import sales from CSV"""
    print(f"📥 استيراد المبيعات من {csv_path}...")
    
    if not os.path.exists(csv_path):
        print(f"⚠️  الملف {csv_path} غير موجود")
        return
    
    cursor = conn.cursor()
    imported = 0
    skipped = 0
    
    try:
        with open(csv_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for i, row in enumerate(reader):
                if i >= limit:
                    break
                
                try:
                    if not row.get('title') or not row.get('value'):
                        skipped += 1
                        continue
                    
                    # Find an available unit
                    cursor.execute("SELECT id FROM units WHERE status = 'available' LIMIT 1")
                    unit_result = cursor.fetchone()
                    
                    if not unit_result:
                        skipped += 1
                        continue
                    
                    unit_id = unit_result[0]
                    sale_status = 'completed' if row.get('stage') in ['مكتمل', 'won'] else 'pending'
                    
                    sale_date = datetime.strptime(row['expectedClose'], '%Y-%m-%d') if row.get('expectedClose') else datetime.now()
                    created_at = datetime.strptime(row['createdAt'], '%Y-%m-%d') if row.get('createdAt') else datetime.now()
                    
                    cursor.execute("""
                        INSERT INTO sales (unitId, customerName, customerPhone, customerEmail, salePrice, saleDate, status, createdAt, updatedAt)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON DUPLICATE KEY UPDATE
                            salePrice = VALUES(salePrice),
                            status = VALUES(status)
                    """, (
                        unit_id, row.get('title', 'عميل غير محدد')[:255], '0500000000', None,
                        int(float(row.get('value', 0))) if row.get('value') else 0,
                        sale_date, sale_status, created_at, datetime.now()
                    ))
                    
                    # Update unit status if sale is completed
                    if sale_status == 'completed':
                        cursor.execute("UPDATE units SET status = 'sold' WHERE id = %s", (unit_id,))
                    
                    imported += 1
                    if imported % 50 == 0:
                        print(f"   تم استيراد {imported} صفقة...")
                        conn.commit()
                        
                except Exception as e:
                    print(f"   خطأ في استيراد صفقة {row.get('title', 'unknown')}: {e}")
                    skipped += 1
                    continue
        
        conn.commit()
        print(f"✅ تم استيراد {imported} صفقة")
        if skipped > 0:
            print(f"⚠️  تم تخطي {skipped} صفقة")
            
    except Exception as e:
        print(f"❌ خطأ في قراءة الملف: {e}")
    finally:
        cursor.close()

def main():
    print("🚀 بدء استيراد البيانات من ملفات CSV...")
    print("=" * 50)
    
    # Get CSV files path
    base_dir = Path(__file__).parent.parent
    csv_dir = base_dir.parent / "Elzoboon-CRM" / "data"
    
    if not csv_dir.exists():
        print(f"❌ مجلد {csv_dir} غير موجود")
        sys.exit(1)
    
    conn = get_db_connection()
    if not conn:
        print("❌ لا يمكن الاتصال بقاعدة البيانات")
        sys.exit(1)
    
    try:
        # Import data
        leads_csv = csv_dir / "leads.csv"
        properties_csv = csv_dir / "properties.csv"
        deals_csv = csv_dir / "deals.csv"
        
        import_leads(conn, leads_csv, limit=500)  # Import first 500 leads
        import_properties(conn, properties_csv, limit=200)  # Import first 200 properties
        import_sales(conn, deals_csv, limit=100)  # Import first 100 sales
        
        print("=" * 50)
        print("✅ اكتمل استيراد البيانات بنجاح!")
        
    except Exception as e:
        print(f"❌ خطأ عام: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    main()

