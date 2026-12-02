import { connection } from "next/server";
import { pushHandlers } from "@/server/api/push-handlers.ts";

export async function GET() {
  await connection();
  return pushHandlers().key();
}
