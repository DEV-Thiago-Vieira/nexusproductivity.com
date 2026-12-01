export type PoolEnv = Record<string, string | undefined>;

const DEFAULT_POOL_LIMIT = 3;

export function poolConfig(url: string | undefined, env: PoolEnv) {
  if (!url) throw new Error("DATABASE_URL is not set");
  const parsed = new URL(url);
  if (parsed.protocol !== "mysql:" && parsed.protocol !== "mariadb:") throw new Error("DATABASE_URL must be a mysql:// URL");
  const limit = Number(env.DATABASE_POOL_LIMIT);
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.slice(1)),
    connectionLimit: Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_POOL_LIMIT,
    idleTimeout: 60,
    ...(env.DATABASE_SSL === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}
