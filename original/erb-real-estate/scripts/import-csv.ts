import { drizzle } from "drizzle-orm/mysql2";
import { eq } from "drizzle-orm";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { parse } from "csv-parse/sync";
import { leads, projects, units, sales, developers } from "../drizzle/schema";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("❌ DATABASE_URL not found");
  process.exit(1);
}

const db = drizzle(DATABASE_URL);

function mapStatus(status: string): "new" | "contacted" | "qualified" | "negotiating" | "won" | "lost" {
  const statusMap: Record<string, "new" | "contacted" | "qualified" | "negotiating" | "won" | "lost"> = {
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
  };
  return statusMap[status] || "new";
}

async function importLeads(limit = 500) {
  console.log("📥 استيراد العملاء (Leads)...");
  const csvPath = path.join(__dirname, "../../Elzoboon-CRM/data/leads.csv");
  
  if (!fs.existsSync(csvPath)) {
    console.warn(`⚠️  الملف غير موجود: ${csvPath}`);
    return;
  }

  try {
    const fileContent = fs.readFileSync(csvPath, "utf-8");
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      encoding: "utf-8",
    });

    let imported = 0;
    let skipped = 0;

    for (let i = 0; i < Math.min(limit, records.length); i++) {
      const row = records[i];
      
      try {
        // Skip if phone is 0 or empty
        if (!row.phone || row.phone === "0" || row.phone.trim() === "") {
          skipped++;
          continue;
        }

        try {
          await db.insert(leads).values({
            name: row.name || "غير محدد",
            phone: row.phone || "",
            email: row.email || null,
            source: row.source || "Kaggle Dataset",
            status: mapStatus(row.status || "new"),
            budget: row.budget ? parseInt(row.budget) : null,
            notes: row.notes || null,
            interestedIn: row.notes || null,
            createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
            updatedAt: new Date(),
          });
        } catch (error: any) {
          // Skip if duplicate (based on phone number)
          if (error.message?.includes("Duplicate") || error.code === "ER_DUP_ENTRY") {
            skipped++;
            continue;
          }
          throw error;
        }

        imported++;
        if (imported % 100 === 0) {
          console.log(`   ✅ تم استيراد ${imported} عميل...`);
        }
      } catch (error: any) {
        console.error(`   ⚠️  خطأ في عميل ${row.name || "unknown"}: ${error.message}`);
        skipped++;
      }
    }

    console.log(`✅ تم استيراد ${imported} عميل`);
    if (skipped > 0) {
      console.log(`⚠️  تم تخطي ${skipped} عميل`);
    }
  } catch (error) {
    console.error("❌ خطأ في قراءة الملف:", error);
  }
}

async function importProperties(limit = 200) {
  console.log("📥 استيراد العقارات (Properties)...");
  const csvPath = path.join(__dirname, "../../Elzoboon-CRM/data/properties.csv");
  
  if (!fs.existsSync(csvPath)) {
    console.warn(`⚠️  الملف غير موجود: ${csvPath}`);
    return;
  }

  try {
    const fileContent = fs.readFileSync(csvPath, "utf-8");
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      encoding: "utf-8",
    });

    // Get or create default developer
    let defaultDeveloperId = 1;
    try {
      const existingDevs = await db.select().from(developers).limit(1);
      if (existingDevs.length === 0) {
        await db.insert(developers).values({
          nameAr: "مطور افتراضي",
          nameEn: "Default Developer",
          status: "active",
        });
        const newDevs = await db.select().from(developers).limit(1);
        defaultDeveloperId = newDevs[0]?.id || 1;
      } else {
        defaultDeveloperId = existingDevs[0].id;
      }
    } catch (error) {
      console.warn("   ⚠️  تحذير: لا يمكن إنشاء مطور افتراضي");
    }

    let imported = 0;
    let skipped = 0;

    for (let i = 0; i < Math.min(limit, records.length); i++) {
      const row = records[i];
      
      try {
        if (!row.title || !row.price) {
          skipped++;
          continue;
        }

        // Create or find project
        const projectName = row.project || row.district || "مشروع غير محدد";
        
        let projectId = 1;
        try {
          const existingProject = await db.select().from(projects)
            .where(eq(projects.nameAr, projectName))
            .limit(1);
          
          if (existingProject.length > 0) {
            projectId = existingProject[0].id;
          } else {
            await db.insert(projects).values({
              developerId: defaultDeveloperId,
              nameAr: projectName,
              nameEn: projectName,
              description: row.title || "",
              location: `${row.city || ""} - ${row.district || ""}`,
              city: row.city || "غير محدد",
              district: row.district || "",
              totalUnits: 1,
              availableUnits: 1,
              startingPrice: parseInt(row.price) || 0,
              status: "completed",
            });
            
            const newProjects = await db.select().from(projects)
              .where(eq(projects.nameAr, projectName))
              .limit(1);
            projectId = newProjects[0]?.id || 1;
          }
        } catch (error: any) {
          console.warn(`   ⚠️  تحذير: لا يمكن إنشاء مشروع ${projectName}: ${error.message}`);
          skipped++;
          continue;
        }

        // Create unit
        const unitType = row.type === "0" ? "apartment" : 
                        row.type === "1" ? "villa" :
                        row.type === "2" ? "apartment" :
                        row.type === "3" ? "villa" : "apartment";

        try {
          await db.insert(units).values({
            projectId: projectId,
            unitNumber: `UNIT-${row.id || imported}`,
            type: unitType as "apartment" | "villa" | "townhouse" | "duplex",
            bedrooms: parseInt(row.beds) || 0,
            bathrooms: parseInt(row.baths) || 0,
            area: parseInt(row.area) || 0,
            price: parseInt(row.price) || 0,
            floor: parseInt(row.floor) || null,
            status: row.status === "متاح" ? "available" : "sold",
            createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
            updatedAt: new Date(),
          });
        } catch (error: any) {
          // Skip if duplicate
          if (error.message?.includes("Duplicate") || error.code === "ER_DUP_ENTRY") {
            skipped++;
            continue;
          }
          throw error;
        }

        imported++;
        if (imported % 50 === 0) {
          console.log(`   ✅ تم استيراد ${imported} عقار...`);
        }
      } catch (error: any) {
        console.error(`   ⚠️  خطأ في عقار ${row.title || "unknown"}: ${error.message}`);
        skipped++;
      }
    }

    console.log(`✅ تم استيراد ${imported} عقار`);
    if (skipped > 0) {
      console.log(`⚠️  تم تخطي ${skipped} عقار`);
    }
  } catch (error) {
    console.error("❌ خطأ في قراءة الملف:", error);
  }
}

async function importSales(limit = 100) {
  console.log("📥 استيراد المبيعات (Sales)...");
  const csvPath = path.join(__dirname, "../../Elzoboon-CRM/data/deals.csv");
  
  if (!fs.existsSync(csvPath)) {
    console.warn(`⚠️  الملف غير موجود: ${csvPath}`);
    return;
  }

  try {
    const fileContent = fs.readFileSync(csvPath, "utf-8");
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      encoding: "utf-8",
    });

    let imported = 0;
    let skipped = 0;

    for (let i = 0; i < Math.min(limit, records.length); i++) {
      const row = records[i];
      
      try {
        if (!row.title || !row.value) {
          skipped++;
          continue;
        }

        // Find an available unit
        const availableUnits = await db.select().from(units)
          .where(eq(units.status, "available"))
          .limit(1);

        if (availableUnits.length === 0) {
          skipped++;
          continue;
        }

        const unitId = availableUnits[0].id;
        const saleStatus = row.stage === "مكتمل" || row.stage === "won" ? "completed" : "pending";

        try {
          await db.insert(sales).values({
            unitId: unitId,
            customerName: (row.title || "عميل غير محدد").substring(0, 255),
            customerPhone: "0500000000",
            customerEmail: null,
            salePrice: parseInt(row.value) || 0,
            saleDate: row.expectedClose ? new Date(row.expectedClose) : new Date(),
            status: saleStatus as "pending" | "completed" | "cancelled",
            createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
            updatedAt: new Date(),
          });
        } catch (error: any) {
          // Skip if duplicate
          if (error.message?.includes("Duplicate") || error.code === "ER_DUP_ENTRY") {
            skipped++;
            continue;
          }
          throw error;
        }

        // Update unit status if sale is completed
        if (saleStatus === "completed") {
          await db.update(units)
            .set({ status: "sold" })
            .where(eq(units.id, unitId));
        }

        imported++;
        if (imported % 50 === 0) {
          console.log(`   ✅ تم استيراد ${imported} صفقة...`);
        }
      } catch (error: any) {
        console.error(`   ⚠️  خطأ في صفقة ${row.title || "unknown"}: ${error.message}`);
        skipped++;
      }
    }

    console.log(`✅ تم استيراد ${imported} صفقة`);
    if (skipped > 0) {
      console.log(`⚠️  تم تخطي ${skipped} صفقة`);
    }
  } catch (error) {
    console.error("❌ خطأ في قراءة الملف:", error);
  }
}

async function main() {
  console.log("🚀 بدء استيراد البيانات من ملفات CSV...");
  console.log("=" .repeat(50));

  try {
    await importLeads(500);  // Import first 500 leads
    await importProperties(200);  // Import first 200 properties
    await importSales(100);  // Import first 100 sales

    console.log("=" .repeat(50));
    console.log("✅ اكتمل استيراد البيانات بنجاح!");
    process.exit(0);
  } catch (error) {
    console.error("❌ خطأ في استيراد البيانات:", error);
    process.exit(1);
  }
}

main();

