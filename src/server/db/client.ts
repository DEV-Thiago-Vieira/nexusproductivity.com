import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import { poolConfig } from "./config.ts";

const cache = globalThis as unknown as { prisma?: PrismaClient };

export function db(): PrismaClient {
  cache.prisma ??= new PrismaClient({ adapter: new PrismaMariaDb(poolConfig(process.env.DATABASE_URL, process.env)) });
  return cache.prisma;
}
