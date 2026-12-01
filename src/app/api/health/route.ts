import { connection } from "next/server";
import pkg from "../../../../package.json";
import { createHealthHandler } from "@/server/api/health.ts";
import { pingDatabase } from "@/server/db/repos.ts";

const handler = createHealthHandler({ pingDatabase, version: pkg.version, env: process.env });

export async function GET() {
  await connection();
  return handler();
}
