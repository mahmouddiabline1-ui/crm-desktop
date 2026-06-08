import { drizzle } from "drizzle-orm/mysql2";
import { eq } from "drizzle-orm";
import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { createObjectCsvReader } from "csv-parse";
import { leads, projects, sales, units } from "../drizzle/schema";
import dotenv from "dotenv";

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("❌ DATABASE_URL not found in environment variables");
  process.exit(1);
}

const db = drizzle(DATABASE_URL);

interface CSVLead {
  id: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  status: string;
  agent: string;
  tags: string;
  createdAt: string;
  budget: string;
  notes: string;
}

interface CSVProject {
  id: string;
  title: string;
  project: string;
  type: string;
  price: string;
  area: string;
  beds: string;
  baths: string;
  status: string;
  floor: string;
  view: string;
  createdAt: string;
  featured: string;
  city: string;
  district: string;
}

interface CSVDeal {
  id: string;
  title: string;
  value: string;
  stage: string;
  probability: string;
  expectedClose: string;
  leadId: string;
  agent: string;
  createdAt: string;
}

interface CSVInvoice {
  id: string;
  client: string;
  amount: string;
  status: string;
  dueDate: string;
  issueDate: string;
  paymentDate: string;
  project: string;
  agent: string;
}

function parseCSV(filePath: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const results: any[] = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (data) => results.push(data))
      .on("end", () => resolve(results))
      .on("error", (error) => reject(error));
  });
}

function mapStatusToEnum(status: string): "new" | "contacted" | "qualified" | "negotiating" | "won" | "lost" {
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

async function importLeads() {
  console.log("📥 استيراد العملاء (Leads)...");
  const csvPath = path.join(__dirname, "../../Elzoboon-CRM/data/leads.csv");
  
  if (!fs.existsSync(csvPath)) {
    console.warn(`⚠️  ملف ${csvPath} غير موجود`);
    return;
  }

  try {
    const rows = await parseCSV(csvPath);
    console.log(`   وجد ${rows.length} عميل في الملف`);

    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
      try {
        // Skip if phone is 0 or empty
        if (!row.phone || row.phone === "0" || row.phone.trim() === "") {
          skipped++;
          continue;
        }

        await db.insert(leads).values({
          name: row.name || "غير محدد",
          phone: row.phone || "",
          email: row.email || null,
          source: row.source || "غير محدد",
          status: mapStatusToEnum(row.status || "new"),
          budget: row.budget ? parseInt(row.budget) : null,
          notes: row.notes || null,
          interestedIn: row.notes || null,
          createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
          updatedAt: new Date(),
        }).onDuplicateKeyUpdate({
          set: {
            name: row.name || "غير محدد",
            phone: row.phone || "",
            email: row.email || null,
            source: row.source || "غير محدد",
            status: mapStatusToEnum(row.status || "new"),
          },
        });

        imported++;
      } catch (error: any) {
        console.error(`   خطأ في استيراد عميل ${row.name}:`, error.message);
        skipped++;
      }
    }

    console.log(`✅ تم استيراد ${imported} عميل`);
    if (skipped > 0) {
      console.log(`⚠️  تم تخطي ${skipped} عميل`);
    }
  } catch (error) {
    console.error("❌ خطأ في قراءة ملف leads.csv:", error);
  }
}

async function importProperties() {
  console.log("📥 استيراد العقارات (Properties)...");
  const csvPath = path.join(__dirname, "../../Elzoboon-CRM/data/properties.csv");
  
  if (!fs.existsSync(csvPath)) {
    console.warn(`⚠️  ملف ${csvPath} غير موجود`);
    return;
  }

  try {
    const rows = await parseCSV(csvPath);
    console.log(`   وجد ${rows.length} عقار في الملف`);

    // First, create a default developer if needed
    const { developers } = await import("../drizzle/schema");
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
      console.warn("   تحذير: لا يمكن إنشاء مطور افتراضي، سيتم استخدام ID=1");
    }

    let imported = 0;
    let skipped = 0;

    for (const row of rows.slice(0, 1000)) { // Limit to first 1000 to avoid overwhelming
      try {
        if (!row.title || !row.price) {
          skipped++;
          continue;
        }

        // Create or find project
        const { projects } = await import("../drizzle/schema");
        const projectName = row.project || row.district || "مشروع غير محدد";
        
        let projectId = 1;
        try {
          const existingProject = await db.select().from(projects)
            .where(eq(projects.nameAr, projectName))
            .limit(1);
          
          if (existingProject.length > 0) {
            projectId = existingProject[0].id;
          } else {
            const result = await db.insert(projects).values({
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
            
            // Get the inserted project ID
            const newProjects = await db.select().from(projects)
              .where(eq(projects.nameAr, projectName))
              .limit(1);
            projectId = newProjects[0]?.id || 1;
          }
        } catch (error: any) {
          console.warn(`   تحذير: لا يمكن إنشاء مشروع ${projectName}:`, error.message);
          skipped++;
          continue;
        }

        // Create unit
        const unitType = row.type === "0" ? "apartment" : 
                        row.type === "1" ? "villa" :
                        row.type === "2" ? "apartment" :
                        row.type === "3" ? "villa" : "apartment";

        await db.insert(units).values({
          projectId: projectId,
          unitNumber: `UNIT-${row.id}`,
          type: unitType as "apartment" | "villa" | "townhouse" | "duplex",
          bedrooms: parseInt(row.beds) || 0,
          bathrooms: parseInt(row.baths) || 0,
          area: parseInt(row.area) || 0,
          price: parseInt(row.price) || 0,
          floor: parseInt(row.floor) || null,
          status: row.status === "متاح" ? "available" : "sold",
          createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
          updatedAt: new Date(),
        }).onDuplicateKeyUpdate({
          set: {
            price: parseInt(row.price) || 0,
            status: row.status === "متاح" ? "available" : "sold",
          },
        });

        imported++;
      } catch (error: any) {
        console.error(`   خطأ في استيراد عقار ${row.title}:`, error.message);
        skipped++;
      }
    }

    console.log(`✅ تم استيراد ${imported} عقار`);
    if (skipped > 0) {
      console.log(`⚠️  تم تخطي ${skipped} عقار`);
    }
  } catch (error) {
    console.error("❌ خطأ في قراءة ملف properties.csv:", error);
  }
}

async function importSales() {
  console.log("📥 استيراد المبيعات (Sales)...");
  const csvPath = path.join(__dirname, "../../Elzoboon-CRM/data/deals.csv");
  
  if (!fs.existsSync(csvPath)) {
    console.warn(`⚠️  ملف ${csvPath} غير موجود`);
    return;
  }

  try {
    const rows = await parseCSV(csvPath);
    console.log(`   وجد ${rows.length} صفقة في الملف`);

    let imported = 0;
    let skipped = 0;

    for (const row of rows.slice(0, 500)) { // Limit to first 500
      try {
        if (!row.title || !row.value) {
          skipped++;
          continue;
        }

        // Find a unit to associate with this sale
        const { units } = await import("../drizzle/schema");
        const availableUnits = await db.select().from(units)
          .where(eq(units.status, "available"))
          .limit(1);

        if (availableUnits.length === 0) {
          skipped++;
          continue;
        }

        const unitId = availableUnits[0].id;
        const saleStatus = row.stage === "مكتمل" || row.stage === "won" ? "completed" : "pending";

        await db.insert(sales).values({
          unitId: unitId,
          customerName: row.title || "عميل غير محدد",
          customerPhone: "0500000000",
          customerEmail: null,
          salePrice: parseInt(row.value) || 0,
          saleDate: row.expectedClose ? new Date(row.expectedClose) : new Date(),
          status: saleStatus as "pending" | "completed" | "cancelled",
          createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
          updatedAt: new Date(),
        }).onDuplicateKeyUpdate({
          set: {
            salePrice: parseInt(row.value) || 0,
            status: saleStatus,
          },
        });

        imported++;
      } catch (error: any) {
        console.error(`   خطأ في استيراد صفقة ${row.title}:`, error.message);
        skipped++;
      }
    }

    console.log(`✅ تم استيراد ${imported} صفقة`);
    if (skipped > 0) {
      console.log(`⚠️  تم تخطي ${skipped} صفقة`);
    }
  } catch (error) {
    console.error("❌ خطأ في قراءة ملف deals.csv:", error);
  }
}

async function main() {
  console.log("🚀 بدء استيراد البيانات من ملفات CSV...");
  console.log("=" .repeat(50));

  try {
    await importLeads();
    await importProperties();
    await importSales();

    console.log("=" .repeat(50));
    console.log("✅ اكتمل استيراد البيانات بنجاح!");
  } catch (error) {
    console.error("❌ خطأ في استيراد البيانات:", error);
    process.exit(1);
  }
}

main();



