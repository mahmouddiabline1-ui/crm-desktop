import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, calculatorSubmissions, InsertCalculatorSubmission } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Calculator submission functions
export async function createCalculatorSubmission(data: InsertCalculatorSubmission) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const result = await db.insert(calculatorSubmissions).values(data);
  return result;
}

export async function getAllCalculatorSubmissions() {
  const db = await getDb();
  if (!db || !process.env.DATABASE_URL) {
    // Use leads as submissions
    const { getAllLeadsMock } = await import("./mock-data");
    return getAllLeadsMock().slice(0, 100).map((lead: any) => ({
      id: lead.id,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      utmSource: lead.source,
      source: lead.source,
      status: lead.status === "won" ? "approved" : lead.status === "lost" ? "rejected" : "pending",
      leadScore: Math.floor(Math.random() * 100),
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt,
    }));
  }

  try {
    const dbSubmissions = await db.select().from(calculatorSubmissions).orderBy(calculatorSubmissions.createdAt);
    if (dbSubmissions.length === 0) {
      const { getAllLeadsMock } = await import("./mock-data");
      return getAllLeadsMock().slice(0, 100).map((lead: any) => ({
        id: lead.id,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        utmSource: lead.source,
        source: lead.source,
        status: lead.status === "won" ? "approved" : lead.status === "lost" ? "rejected" : "pending",
        leadScore: Math.floor(Math.random() * 100),
        createdAt: lead.createdAt,
        updatedAt: lead.updatedAt,
      }));
    }
    return dbSubmissions;
  } catch (error) {
    console.error("[Database] Error fetching submissions, using mock data:", error);
    const { getAllLeadsMock } = await import("./mock-data");
    return getAllLeadsMock().slice(0, 100).map((lead: any) => ({
      id: lead.id,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      utmSource: lead.source,
      source: lead.source,
      status: lead.status === "won" ? "approved" : lead.status === "lost" ? "rejected" : "pending",
      leadScore: Math.floor(Math.random() * 100),
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt,
    }));
  }
}

export async function updateSubmissionStatus(
  id: number,
  status: "pending" | "contacted" | "approved" | "rejected",
  notes?: string
) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const updateData: any = { status };
  if (notes !== undefined) {
    updateData.notes = notes;
  }

  await db
    .update(calculatorSubmissions)
    .set(updateData)
    .where(eq(calculatorSubmissions.id, id));
}

export async function getSubmissionById(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const result = await db
    .select()
    .from(calculatorSubmissions)
    .where(eq(calculatorSubmissions.id, id))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function updateSubmissionStage(
  id: number,
  stage: "lead" | "mql" | "sql" | "meeting" | "proposal" | "contract" | "closed" | "lost"
) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  await db
    .update(calculatorSubmissions)
    .set({ stage })
    .where(eq(calculatorSubmissions.id, id));
}

export async function updateSubmissionLeadScore(id: number, leadScore: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  await db
    .update(calculatorSubmissions)
    .set({ leadScore })
    .where(eq(calculatorSubmissions.id, id));
}

// Bank management functions
export async function getAllBanks() {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { banks } = await import("../drizzle/schema");
  return await db.select().from(banks).orderBy(banks.displayOrder);
}

export async function createBank(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { banks } = await import("../drizzle/schema");
  const result = await db.insert(banks).values(data);
  return result;
}

export async function updateBank(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { banks } = await import("../drizzle/schema");
  await db.update(banks).set(data).where(eq(banks.id, id));
}

export async function deleteBank(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { banks } = await import("../drizzle/schema");
  await db.delete(banks).where(eq(banks.id, id));
}

// Developer management functions
export async function getAllDevelopers() {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { developers } = await import("../drizzle/schema");
  return await db.select().from(developers).orderBy(developers.createdAt);
}

export async function createDeveloper(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { developers } = await import("../drizzle/schema");
  const result = await db.insert(developers).values(data);
  return result;
}

export async function updateDeveloper(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { developers } = await import("../drizzle/schema");
  await db.update(developers).set(data).where(eq(developers.id, id));
}

export async function deleteDeveloper(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { developers, projects } = await import("../drizzle/schema");
  
  // Check if developer has any projects
  const developerProjects = await db.select()
    .from(projects)
    .where(eq(projects.developerId, id))
    .limit(1);
  
  if (developerProjects.length > 0) {
    throw new Error("لا يمكن حذف المطور لأنه يمتلك مشاريع. يجب حذف أو نقل المشاريع أولاً");
  }
  
  await db.delete(developers).where(eq(developers.id, id));
}

// Project management functions
export async function getAllProjects() {
  const db = await getDb();
  if (!db || !process.env.DATABASE_URL) {
    const { getAllProjectsMock } = await import("./mock-data");
    return getAllProjectsMock();
  }

  try {
    const { projects } = await import("../drizzle/schema");
    const dbProjects = await db.select().from(projects).orderBy(projects.createdAt);
    if (dbProjects.length === 0) {
      const { getAllProjectsMock } = await import("./mock-data");
      return getAllProjectsMock();
    }
    return dbProjects;
  } catch (error) {
    console.error("[Database] Error fetching projects, using mock data:", error);
    const { getAllProjectsMock } = await import("./mock-data");
    return getAllProjectsMock();
  }
}

export async function createProject(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { projects } = await import("../drizzle/schema");
  const result = await db.insert(projects).values(data);
  return result;
}

export async function updateProject(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { projects } = await import("../drizzle/schema");
  await db.update(projects).set(data).where(eq(projects.id, id));
}

export async function deleteProject(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { projects, units } = await import("../drizzle/schema");
  
  // Check if project has any units
  const projectUnits = await db.select()
    .from(units)
    .where(eq(units.projectId, id))
    .limit(1);
  
  if (projectUnits.length > 0) {
    throw new Error("لا يمكن حذف المشروع لأنه يحتوي على وحدات. يجب حذف الوحدات أولاً");
  }
  
  await db.delete(projects).where(eq(projects.id, id));
}

// Unit management functions
export async function getAllUnits() {
  const db = await getDb();
  if (!db || !process.env.DATABASE_URL) {
    const { getAllUnitsMock } = await import("./mock-data");
    return getAllUnitsMock();
  }

  try {
    const { units } = await import("../drizzle/schema");
    const dbUnits = await db.select().from(units).orderBy(units.createdAt);
    if (dbUnits.length === 0) {
      const { getAllUnitsMock } = await import("./mock-data");
      return getAllUnitsMock();
    }
    return dbUnits;
  } catch (error) {
    console.error("[Database] Error fetching units, using mock data:", error);
    const { getAllUnitsMock } = await import("./mock-data");
    return getAllUnitsMock();
  }
}

export async function createUnit(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { units } = await import("../drizzle/schema");
  const result = await db.insert(units).values(data);
  
  // Get the inserted unit ID
  const insertId = result[0]?.insertId;
  
  // Log the creation
  if (insertId) {
    await logUnitChange({
      unitId: insertId,
      action: "created",
      newValue: data,
      notes: "تم إنشاء الوحدة"
    });
  }
  
  return result;
}

export async function updateUnit(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { units } = await import("../drizzle/schema");
  
  // Get old values before update
  const oldUnit = await db.select().from(units).where(eq(units.id, id)).limit(1);
  const oldData = oldUnit[0];
  
  // Update the unit
  await db.update(units).set(data).where(eq(units.id, id));
  
  // Log specific changes
  if (oldData) {
    // Log status change
    if (data.status && data.status !== oldData.status) {
      await logUnitChange({
        unitId: id,
        action: "status_changed",
        fieldName: "status",
        oldValue: oldData.status,
        newValue: data.status,
        notes: `تغيير الحالة من ${oldData.status} إلى ${data.status}`
      });
    }
    
    // Log price change
    if (data.price && data.price !== oldData.price) {
      await logUnitChange({
        unitId: id,
        action: "price_changed",
        fieldName: "price",
        oldValue: oldData.price,
        newValue: data.price,
        notes: `تغيير السعر من ${oldData.price} إلى ${data.price} ر.س`
      });
    }
    
    // Log general update if other fields changed
    const changedFields = Object.keys(data).filter(
      key => key !== 'status' && key !== 'price' && data[key] !== oldData[key as keyof typeof oldData]
    );
    
    if (changedFields.length > 0) {
      await logUnitChange({
        unitId: id,
        action: "updated",
        oldValue: oldData,
        newValue: data,
        notes: `تم تعديل الحقول: ${changedFields.join(', ')}`
      });
    }
  }
}

export async function deleteUnit(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { units, sales } = await import("../drizzle/schema");
  
  // Check if unit has any sales
  const unitSales = await db.select()
    .from(sales)
    .where(eq(sales.unitId, id))
    .limit(1);
  
  if (unitSales.length > 0) {
    throw new Error("لا يمكن حذف الوحدة لأنها مرتبطة بعمليات بيع. يجب حذف المبيعات أولاً");
  }
  
  await db.delete(units).where(eq(units.id, id));
}

// Leads management functions
export async function getAllLeads() {
  const db = await getDb();
  if (!db || !process.env.DATABASE_URL) {
    // Use mock data from CSV if database not available
    console.log("[Database] Using mock data from CSV files");
    const { getAllLeadsMock } = await import("./mock-data");
    return getAllLeadsMock();
  }

  try {
    const { leads } = await import("../drizzle/schema");
    const dbLeads = await db.select().from(leads).orderBy(leads.createdAt);
    // If database is empty, fall back to mock data
    if (dbLeads.length === 0) {
      const { getAllLeadsMock } = await import("./mock-data");
      return getAllLeadsMock();
    }
    return dbLeads;
  } catch (error) {
    console.error("[Database] Error fetching leads, using mock data:", error);
    const { getAllLeadsMock } = await import("./mock-data");
    return getAllLeadsMock();
  }
}

export async function createLead(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { leads } = await import("../drizzle/schema");
  const result = await db.insert(leads).values(data);
  return result;
}

export async function updateLead(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { leads } = await import("../drizzle/schema");
  await db.update(leads).set(data).where(eq(leads.id, id));
}

export async function deleteLead(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { leads } = await import("../drizzle/schema");
  await db.delete(leads).where(eq(leads.id, id));
}

// Sales management functions
export async function getAllSales() {
  const db = await getDb();
  if (!db || !process.env.DATABASE_URL) {
    const { getAllSalesMock } = await import("./mock-data");
    return getAllSalesMock();
  }

  try {
    const { sales } = await import("../drizzle/schema");
    const dbSales = await db.select().from(sales).orderBy(sales.createdAt);
    if (dbSales.length === 0) {
      const { getAllSalesMock } = await import("./mock-data");
      return getAllSalesMock();
    }
    return dbSales;
  } catch (error) {
    console.error("[Database] Error fetching sales, using mock data:", error);
    const { getAllSalesMock } = await import("./mock-data");
    return getAllSalesMock();
  }
}

export async function createSale(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { sales, units } = await import("../drizzle/schema");
  
  // Insert the sale
  const result = await db.insert(sales).values(data);
  const saleId = result[0]?.insertId;
  
  // Update unit status if sale is completed
  if (data.status === "completed" && data.unitId) {
    await db.update(units)
      .set({ status: "sold" })
      .where(eq(units.id, data.unitId));
    
    // Log the sale
    await logUnitChange({
      unitId: data.unitId,
      action: "sold",
      fieldName: "status",
      oldValue: "available",
      newValue: "sold",
      saleId: saleId,
      notes: `تم بيع الوحدة لـ ${data.customerName} بسعر ${data.salePrice} ر.س`
    });
  } else if (data.status === "pending" && data.unitId) {
    await db.update(units)
      .set({ status: "reserved" })
      .where(eq(units.id, data.unitId));
    
    // Log the reservation
    await logUnitChange({
      unitId: data.unitId,
      action: "reserved",
      fieldName: "status",
      oldValue: "available",
      newValue: "reserved",
      saleId: saleId,
      notes: `تم حجز الوحدة لـ ${data.customerName}`
    });
  }
  
  return result;
}

export async function updateSale(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { sales, units } = await import("../drizzle/schema");
  
  // Get the current sale to check unitId
  const currentSale = await db.select().from(sales).where(eq(sales.id, id)).limit(1);
  const unitId = data.unitId || currentSale[0]?.unitId;
  
  // Update the sale
  await db.update(sales).set(data).where(eq(sales.id, id));
  
  // Update unit status based on sale status
  if (data.status && unitId) {
    const oldStatus = currentSale[0]?.status;
    
    if (data.status === "completed") {
      await db.update(units)
        .set({ status: "sold" })
        .where(eq(units.id, unitId));
      
      await logUnitChange({
        unitId: unitId,
        action: "sold",
        fieldName: "status",
        oldValue: oldStatus,
        newValue: "completed",
        saleId: id,
        notes: `تم تغيير حالة البيع إلى مكتمل`
      });
    } else if (data.status === "pending") {
      await db.update(units)
        .set({ status: "reserved" })
        .where(eq(units.id, unitId));
      
      await logUnitChange({
        unitId: unitId,
        action: "reserved",
        fieldName: "status",
        oldValue: oldStatus,
        newValue: "pending",
        saleId: id,
        notes: `تم تغيير حالة البيع إلى معلق`
      });
    } else if (data.status === "cancelled") {
      await db.update(units)
        .set({ status: "available" })
        .where(eq(units.id, unitId));
      
      await logUnitChange({
        unitId: unitId,
        action: "cancelled",
        fieldName: "status",
        oldValue: oldStatus,
        newValue: "cancelled",
        saleId: id,
        notes: `تم إلغاء عملية البيع`
      });
    }
  }
}

export async function deleteSale(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { sales, units } = await import("../drizzle/schema");
  
  // Get the sale to retrieve unitId before deletion
  const sale = await db.select().from(sales).where(eq(sales.id, id)).limit(1);
  const unitId = sale[0]?.unitId;
  
  // Delete the sale
  await db.delete(sales).where(eq(sales.id, id));
  
  // Reset unit status to available
  if (unitId) {
    await db.update(units)
      .set({ status: "available" })
      .where(eq(units.id, unitId));
    
    // Log the cancellation
    await logUnitChange({
      unitId: unitId,
      action: "cancelled",
      fieldName: "status",
      oldValue: sale[0]?.status,
      newValue: "available",
      saleId: id,
      notes: `تم حذف عملية البيع وإعادة الوحدة للحالة المتاحة`
    });
  }
}


// Unit History management functions
export async function createUnitHistory(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { unitHistory } = await import("../drizzle/schema");
  await db.insert(unitHistory).values(data);
}

export async function getUnitHistory(unitId: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { unitHistory } = await import("../drizzle/schema");
  return await db.select()
    .from(unitHistory)
    .where(eq(unitHistory.unitId, unitId))
    .orderBy(unitHistory.createdAt);
}

export async function logUnitChange(params: {
  unitId: number;
  action: string;
  fieldName?: string;
  oldValue?: any;
  newValue?: any;
  changedBy?: number;
  changedByName?: string;
  saleId?: number;
  notes?: string;
}) {
  const db = await getDb();
  if (!db) {
    return; // Don't fail the main operation if logging fails
  }

  try {
    const { unitHistory } = await import("../drizzle/schema");
    await db.insert(unitHistory).values({
      unitId: params.unitId,
      action: params.action as any,
      fieldName: params.fieldName || null,
      oldValue: params.oldValue ? JSON.stringify(params.oldValue) : null,
      newValue: params.newValue ? JSON.stringify(params.newValue) : null,
      changedBy: params.changedBy || null,
      changedByName: params.changedByName || null,
      saleId: params.saleId || null,
      notes: params.notes || null,
    });
  } catch (error) {
    console.error('[UnitHistory] Failed to log change:', error);
    // Don't throw - logging should not break the main operation
  }
}


// ============================================
// CMS - Blog Posts Management
// ============================================

export async function getAllBlogPosts() {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { blogPosts } = await import("../drizzle/schema");
  return await db.select().from(blogPosts).orderBy(blogPosts.createdAt);
}

export async function createBlogPost(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { blogPosts } = await import("../drizzle/schema");
  const result = await db.insert(blogPosts).values(data);
  return result;
}

export async function updateBlogPost(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { blogPosts } = await import("../drizzle/schema");
  await db.update(blogPosts).set(data).where(eq(blogPosts.id, id));
}

export async function deleteBlogPost(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { blogPosts } = await import("../drizzle/schema");
  await db.delete(blogPosts).where(eq(blogPosts.id, id));
}

// ============================================
// CMS - Case Studies Management
// ============================================

export async function getAllCaseStudies() {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { caseStudies } = await import("../drizzle/schema");
  return await db.select().from(caseStudies).orderBy(caseStudies.createdAt);
}

export async function createCaseStudy(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { caseStudies } = await import("../drizzle/schema");
  const result = await db.insert(caseStudies).values(data);
  return result;
}

export async function updateCaseStudy(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { caseStudies } = await import("../drizzle/schema");
  await db.update(caseStudies).set(data).where(eq(caseStudies.id, id));
}

export async function deleteCaseStudy(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { caseStudies } = await import("../drizzle/schema");
  await db.delete(caseStudies).where(eq(caseStudies.id, id));
}

// ============================================
// CMS - Team Members Management
// ============================================

export async function getAllTeamMembers() {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { teamMembers } = await import("../drizzle/schema");
  return await db.select().from(teamMembers).orderBy(teamMembers.displayOrder);
}

export async function createTeamMember(data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { teamMembers } = await import("../drizzle/schema");
  const result = await db.insert(teamMembers).values(data);
  return result;
}

export async function updateTeamMember(id: number, data: any) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { teamMembers } = await import("../drizzle/schema");
  await db.update(teamMembers).set(data).where(eq(teamMembers.id, id));
}

export async function deleteTeamMember(id: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const { teamMembers } = await import("../drizzle/schema");
  await db.delete(teamMembers).where(eq(teamMembers.id, id));
}
