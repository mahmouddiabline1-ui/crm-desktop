/**
 * Mock Data from CSV files - works without database
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { parse } from "csv-parse/sync";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CSV_DIR = path.join(__dirname, "../../Elzoboon-CRM/data");

let cachedLeads: any[] | null = null;
let cachedProperties: any[] | null = null;
let cachedDeals: any[] | null = null;
let cachedInvoices: any[] | null = null;

function loadCSV(fileName: string, limit?: number): any[] {
  const filePath = path.join(CSV_DIR, fileName);
  
  if (!fs.existsSync(filePath)) {
    console.warn(`[Mock Data] File not found: ${filePath}`);
    return [];
  }

  try {
    const fileContent = fs.readFileSync(filePath, "utf-8");
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      encoding: "utf-8",
    });

    return limit ? records.slice(0, limit) : records;
  } catch (error) {
    console.error(`[Mock Data] Error reading ${fileName}:`, error);
    return [];
  }
}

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

export function getAllLeadsMock(): any[] {
  if (cachedLeads === null) {
    try {
      const leads = loadCSV("leads.csv", 1000);
      console.log(`[Mock Data] Loaded ${leads.length} leads from CSV`);
      
      cachedLeads = leads
        .filter((row: any) => {
          // Accept all rows that have a name, even if phone is missing
          const name = String(row.name || "").trim();
          return name && name !== "" && name !== "غير محدد";
        })
        .map((row: any, index: number) => {
          const budgetValue = row.budget ? parseFloat(String(row.budget).replace(/,/g, "")) : null;
          const phone = String(row.phone || "").trim();
          // Generate a phone number if missing or "0"
          const finalPhone = (phone && phone !== "0" && phone !== "") 
            ? phone 
            : `050${String(1000000 + index).slice(-7)}`;
          
          return {
            id: parseInt(row.id) || index + 1,
            name: (row.name || "غير محدد").trim(),
            phone: finalPhone,
            email: row.email ? String(row.email).trim() : null,
            source: (row.source || "Kaggle Dataset").trim(),
            status: mapStatus(row.status || "new"),
            budget: budgetValue ? Math.floor(budgetValue) : null,
            notes: row.notes ? String(row.notes).trim() : null,
            interestedIn: row.notes ? String(row.notes).trim() : null,
            createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
            updatedAt: new Date(),
          };
        });
      
      console.log(`[Mock Data] Processed ${cachedLeads.length} valid leads`);
    } catch (error) {
      console.error("[Mock Data] Error loading leads:", error);
      cachedLeads = [];
    }
  }
  return cachedLeads || [];
}

export function getAllPropertiesMock(): any[] {
  if (cachedProperties === null) {
    const properties = loadCSV("properties.csv", 500);
    cachedProperties = properties
      .filter((row: any) => row.title && row.price)
      .map((row: any, index: number) => ({
        id: parseInt(row.id) || index + 1,
        title: row.title || "",
        project: row.project || row.district || "مشروع غير محدد",
        type: row.type || "0",
        price: parseInt(row.price) || 0,
        area: parseInt(row.area) || 0,
        beds: parseInt(row.beds) || 0,
        baths: parseInt(row.baths) || 0,
        status: row.status === "متاح" ? "available" : "sold",
        city: row.city || "غير محدد",
        district: row.district || "",
        createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      }));
  }
  return cachedProperties;
}

export function getAllDealsMock(): any[] {
  if (cachedDeals === null) {
    const deals = loadCSV("deals.csv", 500);
    cachedDeals = deals
      .filter((row: any) => row.title && row.value)
      .map((row: any, index: number) => ({
        id: row.id || `deal-${index}`,
        title: row.title || "",
        value: parseInt(row.value) || 0,
        stage: row.stage || "new",
        probability: parseInt(row.probability) || 25,
        expectedClose: row.expectedClose ? new Date(row.expectedClose) : new Date(),
        leadId: parseInt(row.leadId) || null,
        agent: row.agent || "Auto Generated",
        createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      }));
  }
  return cachedDeals;
}

export function getAllSalesMock(): any[] {
  const deals = getAllDealsMock();
  const properties = getAllPropertiesMock();
  
  return deals.slice(0, 200).map((deal, index) => {
    const property = properties[index % properties.length];
    return {
      id: index + 1,
      unitId: property?.id || index + 1,
      leadId: deal.leadId || null,
      customerName: deal.title.substring(0, 255) || "عميل غير محدد",
      customerPhone: "0500000000",
      customerEmail: null,
      salePrice: deal.value || 0,
      saleDate: deal.expectedClose || new Date(),
      paymentMethod: null,
      financingBank: null,
      notes: null,
      status: deal.stage === "مكتمل" || deal.stage === "won" ? "completed" : "pending",
      soldBy: null,
      createdAt: deal.createdAt || new Date(),
      updatedAt: new Date(),
    };
  });
}

export function getAllProjectsMock(): any[] {
  const properties = getAllPropertiesMock();
  const projectsMap = new Map<string, any>();
  
  properties.forEach((prop: any) => {
    const projectName = prop.project || prop.district || "مشروع غير محدد";
    if (!projectsMap.has(projectName)) {
      projectsMap.set(projectName, {
        id: projectsMap.size + 1,
        developerId: 1,
        nameAr: projectName,
        nameEn: projectName,
        description: prop.title || "",
        location: `${prop.city || ""} - ${prop.district || ""}`,
        city: prop.city || "غير محدد",
        district: prop.district || "",
        images: null,
        totalUnits: 1,
        availableUnits: prop.status === "available" ? 1 : 0,
        startingPrice: prop.price || 0,
        startDate: null,
        completionDate: null,
        status: "completed",
        createdAt: prop.createdAt || new Date(),
        updatedAt: new Date(),
      });
    }
  });
  
  return Array.from(projectsMap.values());
}

export function getAllUnitsMock(): any[] {
  const properties = getAllPropertiesMock();
  const projects = getAllProjectsMock();
  const projectMap = new Map(projects.map((p: any) => [p.nameAr, p.id]));
  
  return properties.map((prop: any, index: number) => {
    const projectName = prop.project || prop.district || "مشروع غير محدد";
    const projectId = projectMap.get(projectName) || 1;
    
    const unitType = prop.type === "0" ? "apartment" : 
                    prop.type === "1" ? "villa" :
                    prop.type === "2" ? "apartment" :
                    prop.type === "3" ? "villa" : "apartment";

    return {
      id: parseInt(prop.id) || index + 1,
      projectId: projectId,
      unitNumber: `UNIT-${prop.id || index + 1}`,
      type: unitType,
      bedrooms: prop.beds || 0,
      bathrooms: prop.baths || 0,
      area: prop.area || 0,
      price: prop.price || 0,
      floor: parseInt(prop.floor) || null,
      images: null,
      features: null,
      status: prop.status || "available",
      createdAt: prop.createdAt || new Date(),
      updatedAt: new Date(),
    };
  });
}

export function getStatisticsMock(): any {
  const leads = getAllLeadsMock();
  const projects = getAllProjectsMock();
  const units = getAllUnitsMock();
  const sales = getAllSalesMock();
  
  const now = new Date();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const newDealsThisMonth = sales.filter((s: any) => 
    new Date(s.createdAt) >= firstDayOfMonth
  ).length;
  
  const totalSalesRevenue = sales
    .filter((s: any) => s.status === "completed")
    .reduce((sum: number, s: any) => sum + (s.salePrice || 0), 0);
  
  return {
    totalSubmissions: leads.length,
    newSubmissions: leads.filter((l: any) => {
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return new Date(l.createdAt) >= sevenDaysAgo;
    }).length,
    approvedSubmissions: 0,
    rejectedSubmissions: 0,
    approvalRate: 0,
    rejectionRate: 0,
    recentSubmissions: [],
    totalProjects: projects.length,
    totalUnits: units.length,
    availableUnits: units.filter((u: any) => u.status === "available").length,
    soldUnits: units.filter((u: any) => u.status === "sold").length,
    totalSales: sales.length,
    hotLeads: 0,
    warmLeads: 0,
    coldLeads: 0,
    stageDistribution: {
      lead: 0,
      mql: 0,
      sql: 0,
      meeting: 0,
      proposal: 0,
      contract: 0,
      closed: 0,
      lost: 0,
    },
  };
}

