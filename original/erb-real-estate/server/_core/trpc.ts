import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    // In development mode without OAuth configured, allow access with a mock admin user
    const isDevelopment = process.env.NODE_ENV === "development";
    const hasOAuth = !!process.env.OAUTH_SERVER_URL;

    if (!hasOAuth && isDevelopment) {
      // Create a mock admin user for development
      const mockUser = {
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
      
      console.warn("[DEV] OAuth not configured - using mock admin user for development");
      
      return next({
        ctx: {
          ...ctx,
          user: mockUser,
        },
      });
    }

    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);
