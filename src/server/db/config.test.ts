import { test } from "node:test";
import assert from "node:assert/strict";
import { poolConfig } from "./config.ts";

test("pool read from DATABASE_URL, with few connections per serverless instance", () => {
  assert.deepEqual(poolConfig("mysql://nexus:p%40ss%3Aw0rd@db.example.com:3307/nexus", {}), {
    host: "db.example.com",
    port: 3307,
    user: "nexus",
    password: "p@ss:w0rd",
    database: "nexus",
    connectionLimit: 3,
    idleTimeout: 60,
  });
});

test("default port, configurable pool limit and SSL", () => {
  const config = poolConfig("mysql://u:p@localhost/app", { DATABASE_POOL_LIMIT: "5", DATABASE_SSL: "true" });
  assert.equal(config.port, 3306);
  assert.equal(config.connectionLimit, 5);
  assert.deepEqual(config.ssl, { rejectUnauthorized: true });
});

test("an invalid pool limit uses the default", () => {
  assert.equal(poolConfig("mysql://u:p@localhost/app", { DATABASE_POOL_LIMIT: "zero" }).connectionLimit, 3);
  assert.equal(poolConfig("mysql://u:p@localhost/app", { DATABASE_POOL_LIMIT: "0" }).connectionLimit, 3);
});

test("a missing URL or one for another database is refused", () => {
  assert.throws(() => poolConfig(undefined, {}));
  assert.throws(() => poolConfig("postgres://u:p@localhost/app", {}));
});
