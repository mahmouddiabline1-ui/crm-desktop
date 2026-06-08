import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  // In development mode without OAuth, skip authentication
  const isDevelopment = process.env.NODE_ENV === "development";
  const hasOAuth = !!process.env.OAUTH_SERVER_URL;

  if (!hasOAuth && isDevelopment) {
    // Return null user, adminProcedure will handle mock user
    return {
      req: opts.req,
      res: opts.res,
      user: null,
    };
  }

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
