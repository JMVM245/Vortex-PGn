import "server-only";
import { PrismaClient } from "@prisma/client";

const prismaGlobal = globalThis as unknown as { vortexPrisma?: PrismaClient };

export const prisma = prismaGlobal.vortexPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") prismaGlobal.vortexPrisma = prisma;
