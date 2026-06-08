import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, adminProcedure } from "./_core/trpc";
import { z } from "zod";
import { createCalculatorSubmission, getAllCalculatorSubmissions } from "./db";
import { notifyOwnerAboutSubmission, sendCustomerConfirmation } from "./whatsapp";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => {
      // In development mode without OAuth, return mock admin user
      const isDevelopment = process.env.NODE_ENV === "development";
      const hasOAuth = !!process.env.OAUTH_SERVER_URL;
      
      if (!hasOAuth && isDevelopment && !opts.ctx.user) {
        return {
          id: 1,
          openId: "dev-admin",
          name: "Development Admin",
          email: "admin@dev.local",
          role: "admin" as const,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastSignedIn: new Date(),
          loginMethod: null,
        };
      }
      
      return opts.ctx.user;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  admin: router({
    updateSubmissionStatus: adminProcedure
      .input(
        z.object({
          id: z.number(),
          status: z.enum(["pending", "contacted", "approved", "rejected"]),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateSubmissionStatus } = await import("./db");
        await updateSubmissionStatus(input.id, input.status, input.notes);
        return { success: true };
      }),

    updateSubmissionStage: adminProcedure
      .input(
        z.object({
          id: z.number(),
          stage: z.enum(["lead", "mql", "sql", "meeting", "proposal", "contract", "closed", "lost"]),
        })
      )
      .mutation(async ({ input }) => {
        const { updateSubmissionStage } = await import("./db");
        await updateSubmissionStage(input.id, input.stage);
        return { success: true };
      }),

    recalculateLeadScore: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { getSubmissionById, updateSubmissionLeadScore } = await import("./db");
        const { calculateLeadScore } = await import("./lib/lead-scoring");
        
        const submission = await getSubmissionById(input.id);
        if (!submission) throw new Error("Submission not found");
        
        const newScore = calculateLeadScore(submission);
        await updateSubmissionLeadScore(input.id, newScore);
        
        return { success: true, leadScore: newScore };
      }),

    // Bank management
    getAllBanks: adminProcedure.query(async () => {
      const { getAllBanks } = await import("./db");
      return await getAllBanks().catch(() => []);
    }),

    createBank: adminProcedure
      .input(
        z.object({
          nameAr: z.string(),
          nameEn: z.string().optional(),
          profitMargin: z.number(),
          maxDeductionPercentage: z.number(),
          minSalary: z.number(),
          maxFinancingAmount: z.number(),
          minDuration: z.number(),
          maxDuration: z.number(),
          adminFees: z.number().optional(),
          insuranceRate: z.number().optional(),
          isActive: z.boolean(),
        })
      )
      .mutation(async ({ input }) => {
        const { createBank } = await import("./db");
        return await createBank(input);
      }),

    updateBank: adminProcedure
      .input(
        z.object({
          id: z.number(),
          nameAr: z.string(),
          nameEn: z.string().optional(),
          profitMargin: z.number(),
          maxDeductionPercentage: z.number(),
          minSalary: z.number(),
          maxFinancingAmount: z.number(),
          minDuration: z.number(),
          maxDuration: z.number(),
          adminFees: z.number().optional(),
          insuranceRate: z.number().optional(),
          isActive: z.boolean(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateBank } = await import("./db");
        const { id, ...data } = input;
        return await updateBank(id, data);
      }),

    deleteBank: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteBank } = await import("./db");
        return await deleteBank(input.id);
      }),

    // Developer management
    getAllDevelopers: adminProcedure.query(async () => {
      const { getAllDevelopers } = await import("./db");
      return await getAllDevelopers().catch(() => []);
    }),

    createDeveloper: adminProcedure
      .input(
        z.object({
          nameAr: z.string(),
          nameEn: z.string().optional(),
          description: z.string().optional(),
          contactPerson: z.string().optional(),
          email: z.string().optional(),
          phone: z.string().optional(),
          address: z.string().optional(),
          website: z.string().optional(),
          status: z.enum(["active", "inactive"]),
        })
      )
      .mutation(async ({ input }) => {
        const { createDeveloper } = await import("./db");
        return await createDeveloper(input);
      }),

    updateDeveloper: adminProcedure
      .input(
        z.object({
          id: z.number(),
          nameAr: z.string(),
          nameEn: z.string().optional(),
          description: z.string().optional(),
          contactPerson: z.string().optional(),
          email: z.string().optional(),
          phone: z.string().optional(),
          address: z.string().optional(),
          website: z.string().optional(),
          status: z.enum(["active", "inactive"]),
        })
      )
      .mutation(async ({ input }) => {
        const { updateDeveloper } = await import("./db");
        const { id, ...data } = input;
        return await updateDeveloper(id, data);
      }),

    deleteDeveloper: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteDeveloper } = await import("./db");
        return await deleteDeveloper(input.id);
      }),

    // Project management
    getAllProjects: adminProcedure.query(async () => {
      const { getAllProjects } = await import("./db");
      return await getAllProjects().catch(() => []);
    }),

    createProject: adminProcedure
      .input(
        z.object({
          developerId: z.number(),
          nameAr: z.string(),
          nameEn: z.string().optional(),
          description: z.string().optional(),
          location: z.string().optional(),
          city: z.string().optional(),
          district: z.string().optional(),
          totalUnits: z.number(),
          availableUnits: z.number(),
          startingPrice: z.number(),
          status: z.enum(["planning", "under_construction", "completed", "delivered"]),
        })
      )
      .mutation(async ({ input }) => {
        const { createProject } = await import("./db");
        return await createProject(input);
      }),

    updateProject: adminProcedure
      .input(
        z.object({
          id: z.number(),
          developerId: z.number(),
          nameAr: z.string(),
          nameEn: z.string().optional(),
          description: z.string().optional(),
          location: z.string().optional(),
          city: z.string().optional(),
          district: z.string().optional(),
          totalUnits: z.number(),
          availableUnits: z.number(),
          startingPrice: z.number(),
          status: z.enum(["planning", "under_construction", "completed", "delivered"]),
        })
      )
      .mutation(async ({ input }) => {
        const { updateProject } = await import("./db");
        const { id, ...data } = input;
        return await updateProject(id, data);
      }),

    deleteProject: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteProject } = await import("./db");
        return await deleteProject(input.id);
      }),

    // Units Management
    getAllUnits: adminProcedure.query(async () => {
      const { getAllUnits } = await import("./db");
      return await getAllUnits().catch(() => []);
    }),

    createUnit: adminProcedure
      .input(
        z.object({
          projectId: z.number(),
          unitNumber: z.string(),
          type: z.enum(["apartment", "villa", "townhouse", "duplex"]),
          bedrooms: z.number(),
          bathrooms: z.number(),
          area: z.number(),
          price: z.number(),
          floor: z.number().optional(),
          status: z.enum(["available", "reserved", "sold"]),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createUnit } = await import("./db");
        return await createUnit(input);
      }),

    updateUnit: adminProcedure
      .input(
        z.object({
          id: z.number(),
          projectId: z.number().optional(),
          unitNumber: z.string().optional(),
          type: z.enum(["apartment", "villa", "townhouse", "duplex"]).optional(),
          bedrooms: z.number().optional(),
          bathrooms: z.number().optional(),
          area: z.number().optional(),
          price: z.number().optional(),
          floor: z.number().optional(),
          status: z.enum(["available", "reserved", "sold"]).optional(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateUnit } = await import("./db");
        return await updateUnit(input.id, input);
      }),

    deleteUnit: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteUnit } = await import("./db");
        return await deleteUnit(input.id);
      }),

    // Leads Management
    getAllLeads: adminProcedure.query(async () => {
      try {
        const { getAllLeads } = await import("./db");
        return await getAllLeads().catch(() => []);
      } catch (error) {
        console.warn("[Leads] Error fetching leads:", error);
        return [];
      }
    }),

    createLead: adminProcedure
      .input(
        z.object({
          name: z.string(),
          phone: z.string(),
          email: z.string().optional(),
          source: z.string().optional(),
          interestedIn: z.string().optional(),
          budget: z.number().optional(),
          notes: z.string().optional(),
          status: z.enum(["new", "contacted", "qualified", "negotiating", "won", "lost"]),
        })
      )
      .mutation(async ({ input }) => {
        const { createLead } = await import("./db");
        return await createLead(input);
      }),

    updateLead: adminProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().optional(),
          source: z.string().optional(),
          interestedIn: z.string().optional(),
          budget: z.number().optional(),
          notes: z.string().optional(),
          status: z.enum(["new", "contacted", "qualified", "negotiating", "won", "lost"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateLead } = await import("./db");
        const { id, ...data } = input;
        return await updateLead(id, data);
      }),

    deleteLead: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteLead } = await import("./db");
        return await deleteLead(input.id);
      }),

    // Sales Management
    getAllSales: adminProcedure.query(async () => {
      const { getAllSales } = await import("./db");
      return await getAllSales().catch(() => []);
    }),

    createSale: adminProcedure
      .input(
        z.object({
          unitId: z.number(),
          customerName: z.string(),
          customerPhone: z.string(),
          customerEmail: z.string().optional(),
          salePrice: z.number(),
          commission: z.number().optional(),
          paymentMethod: z.string().optional(),
          financingBank: z.string().optional(),
          saleDate: z.date(),
          status: z.enum(["pending", "completed", "cancelled"]),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createSale } = await import("./db");
        return await createSale(input);
      }),

    updateSale: adminProcedure
      .input(
        z.object({
          id: z.number(),
          unitId: z.number().optional(),
          customerName: z.string().optional(),
          customerPhone: z.string().optional(),
          customerEmail: z.string().optional(),
          salePrice: z.number().optional(),
          commission: z.number().optional(),
          paymentMethod: z.string().optional(),
          financingBank: z.string().optional(),
          saleDate: z.date().optional(),
          status: z.enum(["pending", "completed", "cancelled"]).optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateSale } = await import("./db");
        return await updateSale(input.id, input);
      }),

    deleteSale: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteSale } = await import("./db");
        return await deleteSale(input.id);
      }),

    getUnitHistory: adminProcedure
      .input(z.object({ unitId: z.number() }))
      .query(async ({ input }) => {
        const { getUnitHistory } = await import("./db");
        return await getUnitHistory(input.unitId);
      }),

    getStatistics: adminProcedure.query(async () => {
      try {
        // Use mock data if database not available
        if (!process.env.DATABASE_URL) {
          const { getStatisticsMock } = await import("./mock-data");
          return getStatisticsMock();
        }
        
        const submissions = await getAllCalculatorSubmissions().catch(() => []);
        const totalSubmissions = submissions.length;
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        const newSubmissions = submissions.filter(
          (s) => new Date(s.createdAt) >= sevenDaysAgo
        ).length;
        
        const approvedSubmissions = submissions.filter(
          (s) => s.status === "approved"
        ).length;
        
        const rejectedSubmissions = submissions.filter(
          (s) => s.status === "rejected"
        ).length;
        
        const approvalRate = totalSubmissions > 0 
          ? Math.round((approvedSubmissions / totalSubmissions) * 100)
          : 0;
        
        const rejectionRate = totalSubmissions > 0
          ? Math.round((rejectedSubmissions / totalSubmissions) * 100)
          : 0;
        
        const recentSubmissions = submissions
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 5);
        
        // CRM Statistics
        const { getAllProjects, getAllUnits, getAllSales } = await import("./db");
        const projects = await getAllProjects().catch(() => []);
        const units = await getAllUnits().catch(() => []);
        const sales = await getAllSales().catch(() => []);
        
        const totalProjects = projects.length;
        const totalUnits = units.length;
        const availableUnits = units.filter(u => u.status === "available").length;
        const soldUnits = units.filter(u => u.status === "sold").length;
        const totalSales = sales.length;
        
        // Lead Score Distribution
        const hotLeads = submissions.filter(s => (s.leadScore || 0) >= 80).length;
        const warmLeads = submissions.filter(s => (s.leadScore || 0) >= 50 && (s.leadScore || 0) < 80).length;
        const coldLeads = submissions.filter(s => (s.leadScore || 0) < 50).length;
        
        // Sales Funnel Stages
        const stageDistribution = {
          lead: submissions.filter(s => s.stage === "lead").length,
          mql: submissions.filter(s => s.stage === "mql").length,
          sql: submissions.filter(s => s.stage === "sql").length,
          meeting: submissions.filter(s => s.stage === "meeting").length,
          proposal: submissions.filter(s => s.stage === "proposal").length,
          contract: submissions.filter(s => s.stage === "contract").length,
          closed: submissions.filter(s => s.stage === "closed").length,
          lost: submissions.filter(s => s.stage === "lost").length,
        };
        
        return {
          totalSubmissions,
          newSubmissions,
          approvedSubmissions,
          rejectedSubmissions,
          approvalRate,
          rejectionRate,
          recentSubmissions,
          // CRM Stats
          totalProjects,
          totalUnits,
          availableUnits,
          soldUnits,
          totalSales,
          // Lead Score
          hotLeads,
          warmLeads,
          coldLeads,
          // Sales Funnel
          stageDistribution,
        };
      } catch (error) {
        console.warn("[Statistics] Database not available, returning empty stats:", error);
        // Return empty statistics if database is not available
        return {
          totalSubmissions: 0,
          newSubmissions: 0,
          approvedSubmissions: 0,
          rejectedSubmissions: 0,
          approvalRate: 0,
          rejectionRate: 0,
          recentSubmissions: [],
          totalProjects: 0,
          totalUnits: 0,
          availableUnits: 0,
          soldUnits: 0,
          totalSales: 0,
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
    }),

    // CMS - Blog Posts Management
    getAllBlogPosts: adminProcedure.query(async () => {
      const { getAllBlogPosts } = await import("./db");
      return await getAllBlogPosts().catch(() => []);
    }),

    createBlogPost: adminProcedure
      .input(
        z.object({
          title: z.string(),
          slug: z.string(),
          excerpt: z.string().optional(),
          content: z.string(),
          coverImage: z.string().optional(),
          category: z.string(),
          tags: z.string().optional(),
          isPublished: z.boolean(),
          publishedAt: z.date().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { createBlogPost } = await import("./db");
        return await createBlogPost({
          ...input,
          authorId: ctx.user!.id,
        });
      }),

    updateBlogPost: adminProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          slug: z.string().optional(),
          excerpt: z.string().optional(),
          content: z.string().optional(),
          coverImage: z.string().optional(),
          category: z.string().optional(),
          tags: z.string().optional(),
          isPublished: z.boolean().optional(),
          publishedAt: z.date().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateBlogPost } = await import("./db");
        const { id, ...data } = input;
        return await updateBlogPost(id, data);
      }),

    deleteBlogPost: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteBlogPost } = await import("./db");
        return await deleteBlogPost(input.id);
      }),

    // CMS - Case Studies Management
    getAllCaseStudies: adminProcedure.query(async () => {
      const { getAllCaseStudies } = await import("./db");
      return await getAllCaseStudies().catch(() => []);
    }),

    createCaseStudy: adminProcedure
      .input(
        z.object({
          title: z.string(),
          slug: z.string(),
          clientName: z.string(),
          projectType: z.string(),
          challenge: z.string(),
          solution: z.string(),
          results: z.string(),
          coverImage: z.string().optional(),
          images: z.string().optional(),
          isPublished: z.boolean(),
          publishedAt: z.date().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createCaseStudy } = await import("./db");
        return await createCaseStudy(input);
      }),

    updateCaseStudy: adminProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          slug: z.string().optional(),
          clientName: z.string().optional(),
          projectType: z.string().optional(),
          challenge: z.string().optional(),
          solution: z.string().optional(),
          results: z.string().optional(),
          coverImage: z.string().optional(),
          images: z.string().optional(),
          isPublished: z.boolean().optional(),
          publishedAt: z.date().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateCaseStudy } = await import("./db");
        const { id, ...data } = input;
        return await updateCaseStudy(id, data);
      }),

    deleteCaseStudy: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteCaseStudy } = await import("./db");
        return await deleteCaseStudy(input.id);
      }),

    // CMS - Team Members Management
    getAllTeamMembers: adminProcedure.query(async () => {
      const { getAllTeamMembers } = await import("./db");
      return await getAllTeamMembers().catch(() => []);
    }),

    createTeamMember: adminProcedure
      .input(
        z.object({
          name: z.string(),
          position: z.string(),
          bio: z.string().optional(),
          photo: z.string().optional(),
          email: z.string().optional(),
          phone: z.string().optional(),
          linkedin: z.string().optional(),
          displayOrder: z.number().optional(),
          status: z.enum(["active", "inactive"]),
        })
      )
      .mutation(async ({ input }) => {
        const { createTeamMember } = await import("./db");
        return await createTeamMember(input);
      }),

    updateTeamMember: adminProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          position: z.string().optional(),
          bio: z.string().optional(),
          photo: z.string().optional(),
          email: z.string().optional(),
          phone: z.string().optional(),
          linkedin: z.string().optional(),
          displayOrder: z.number().optional(),
          status: z.enum(["active", "inactive"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateTeamMember } = await import("./db");
        const { id, ...data } = input;
        return await updateTeamMember(id, data);
      }),

    deleteTeamMember: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { deleteTeamMember } = await import("./db");
        return await deleteTeamMember(input.id);
      }),
  }),

  calculator: router({
    submit: publicProcedure
      .input(
        z.object({
          name: z.string(),
          phone: z.string(),
          age: z.number(),
          job: z.string(),
          salary: z.number(),
          salaryBank: z.string().nullable(),
          financingAmount: z.number(),
          financingDuration: z.number(),
          commitment1Amount: z.number(),
          commitment1RemainingMonths: z.number(),
          commitment2Amount: z.number(),
          commitment2RemainingMonths: z.number(),
          calculationType: z.enum(["standard", "increasing", "decreasing"]).default("standard"),
          // UTM tracking
          utmSource: z.string().optional(),
          utmMedium: z.string().optional(),
          utmCampaign: z.string().optional(),
          utmContent: z.string().optional(),
          utmTerm: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Simple calculation for monthly payment
        const principal = input.financingAmount;
        const years = input.financingDuration;
        const annualRate = 0.04; // 4% default
        const monthlyRate = annualRate / 12;
        const numberOfPayments = years * 12;
        
        const monthlyPayment = Math.round(
          principal * (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) / 
          (Math.pow(1 + monthlyRate, numberOfPayments) - 1)
        );
        
        const totalCost = monthlyPayment * numberOfPayments;
        const totalInterest = totalCost - principal;

        // Get IP and user agent
        const ipAddress = ctx.req.ip || ctx.req.headers['x-forwarded-for'] as string || null;
        const userAgent = ctx.req.headers['user-agent'] || null;

        // Use UTM parameters from input (sent by frontend)
        const utmSource = input.utmSource || null;
        const utmMedium = input.utmMedium || null;
        const utmCampaign = input.utmCampaign || null;
        const utmContent = input.utmContent || null;
        const utmTerm = input.utmTerm || null;

        // Calculate lead score
        const { calculateLeadScore } = await import("./lib/lead-scoring");
        const leadScore = calculateLeadScore({
          ...input,
          utmSource,
          utmMedium,
          utmCampaign,
          utmContent,
          utmTerm,
        });

        // Save to database
        await createCalculatorSubmission({
          ...input,
          monthlyPayment,
          totalInterest,
          totalCost,
          ipAddress,
          userAgent,
          leadScore,
          stage: 'lead',
          utmSource,
          utmMedium,
          utmCampaign,
          utmContent,
          utmTerm,
        });

        // Send WhatsApp notifications
        try {
          await Promise.all([
            notifyOwnerAboutSubmission({
              name: input.name,
              phone: input.phone,
              salary: input.salary,
              financingAmount: input.financingAmount,
              financingDuration: input.financingDuration,
              monthlyPayment,
              totalInterest,
              totalCost,
            }),
            sendCustomerConfirmation({
              name: input.name,
              phone: input.phone,
              salary: input.salary,
              financingAmount: input.financingAmount,
              financingDuration: input.financingDuration,
              monthlyPayment,
              totalInterest,
              totalCost,
            }),
          ]);
        } catch (error) {
          console.error('[Calculator] Failed to send WhatsApp notifications:', error);
          // Don't fail the request if notifications fail
        }

        return {
          success: true,
          monthlyPayment,
          totalInterest,
          totalCost,
        };
      }),
    
    list: publicProcedure.query(async () => {
      return await getAllCalculatorSubmissions().catch(() => []);
    }),
  }),

  // Public Team Members endpoint
  team: router({
    getAll: publicProcedure.query(async () => {
      const { getAllTeamMembers } = await import("./db");
      return await getAllTeamMembers().catch(() => []);
    }),
  }),
});

export type AppRouter = typeof appRouter;
