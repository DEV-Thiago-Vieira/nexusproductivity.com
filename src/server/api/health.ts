import { json } from "./http.ts";

export type HealthStatus = "ok" | "degraded" | "down";

export type Health = {
  status: HealthStatus;
  version: string;
  checkedAt: string;
  checks: {
    database: { ok: boolean; latencyMs: number | null };
    auth: { ok: boolean; google: boolean };
  };
};

export type HealthDeps = {
  pingDatabase: () => Promise<void>;
  version: string;
  env: Record<string, string | undefined>;
  now?: () => Date;
  elapsed?: () => number;
  timeoutMs?: number;
};

const has = (value: string | undefined) => typeof value === "string" && value.trim() !== "";

function withTimeout(promise: Promise<void>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createHealthHandler({
  pingDatabase,
  version,
  env,
  now = () => new Date(),
  elapsed = () => performance.now(),
  timeoutMs = 3000,
}: HealthDeps) {
  return async (): Promise<Response> => {
    const start = elapsed();
    const database = await withTimeout(pingDatabase(), timeoutMs).then(
      () => ({ ok: true, latencyMs: Math.round(elapsed() - start) }),
      () => ({ ok: false, latencyMs: null }),
    );
    const auth = { ok: has(env.AUTH_SECRET), google: has(env.AUTH_GOOGLE_ID) && has(env.AUTH_GOOGLE_SECRET) };
    const status: HealthStatus = !database.ok ? "down" : auth.ok ? "ok" : "degraded";
    const body: Health = { status, version, checkedAt: now().toISOString(), checks: { database, auth } };
    return json(body, status === "down" ? 503 : 200);
  };
}
