import { PrismaClient } from "@prisma/client";

// Reuse one client in development (hot reload), one per process in production.
const globalForPrisma = globalThis;
export const prisma =
  globalForPrisma.__gallcomPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__gallcomPrisma = prisma;
}