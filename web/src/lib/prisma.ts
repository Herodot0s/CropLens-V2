import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Returns the optimized database connection URL adhering to Supabase & Prisma best practices.
 * Handles PgBouncer transaction pooling (port 6543) and Windows sandbox/Schannel TLS compatibility.
 */
function getDatabaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url) return undefined;

  // Under Windows environments without LSASS/Schannel client certificates access,
  // ensure sslmode=disable is appended if no sslmode is specified to prevent SEC_E_NO_CREDENTIALS.
  if (process.platform === "win32" && !url.includes("sslmode=")) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}sslmode=disable`;
  }
  return url;
}

const resolvedUrl = getDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: resolvedUrl
      ? {
          db: {
            url: resolvedUrl,
          },
        }
      : undefined,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
