import { test } from "node:test";
import assert from "node:assert/strict";
import { poolConfig } from "./config.ts";

test("pool lido da DATABASE_URL, com poucas conexões por instância serverless", () => {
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

test("porta padrão, limite do pool e SSL configuráveis", () => {
  const config = poolConfig("mysql://u:p@localhost/app", { DATABASE_POOL_LIMIT: "5", DATABASE_SSL: "true" });
  assert.equal(config.port, 3306);
  assert.equal(config.connectionLimit, 5);
  assert.deepEqual(config.ssl, { rejectUnauthorized: true });
});

test("limite do pool inválido usa o padrão", () => {
  assert.equal(poolConfig("mysql://u:p@localhost/app", { DATABASE_POOL_LIMIT: "zero" }).connectionLimit, 3);
  assert.equal(poolConfig("mysql://u:p@localhost/app", { DATABASE_POOL_LIMIT: "0" }).connectionLimit, 3);
});

test("URL ausente ou de outro banco é recusada", () => {
  assert.throws(() => poolConfig(undefined, {}));
  assert.throws(() => poolConfig("postgres://u:p@localhost/app", {}));
});
