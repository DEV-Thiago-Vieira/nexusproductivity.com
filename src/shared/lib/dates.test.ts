import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, formatDay, isDayKey, isTimeKey, msUntilNextMidnight, msUntilTime, toDayKey, toTimeKey, weekdayNames, weekdayOf } from "./dates.ts";

test("toDayKey usa a data local com zeros à esquerda", () => {
  assert.equal(toDayKey(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(toDayKey(new Date(2026, 11, 31, 0, 0)), "2026-12-31");
});

test("addDays atravessa mês, ano e ano bissexto", () => {
  assert.equal(addDays("2026-01-31", 1), "2026-02-01");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("2027-02-28", 1), "2027-03-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("chaves de dia são comparáveis como string", () => {
  assert.ok("2026-09-30" < "2026-10-01");
  assert.ok("2026-12-31" < "2027-01-01");
});

test("msUntilNextMidnight", () => {
  assert.equal(msUntilNextMidnight(new Date(2026, 4, 10, 23, 59, 0)), 60_000);
});

test("weekdayOf usa o dia da semana local", () => {
  assert.equal(weekdayOf("2026-01-04"), 0); // domingo
  assert.equal(weekdayOf("2026-01-05"), 1); // segunda
  assert.equal(weekdayOf("2026-01-10"), 6); // sábado
});

test("isDayKey aceita só datas reais no formato YYYY-MM-DD", () => {
  assert.ok(isDayKey("2028-02-29"));
  assert.ok(!isDayKey("2027-02-29"));
  assert.ok(!isDayKey("2026-1-5"));
  assert.ok(!isDayKey(""));
  assert.ok(!isDayKey(null));
});

test("isTimeKey aceita só HH:MM válido", () => {
  assert.ok(isTimeKey("00:00"));
  assert.ok(isTimeKey("08:05"));
  assert.ok(isTimeKey("23:59"));
  assert.ok(!isTimeKey("24:00"));
  assert.ok(!isTimeKey("8:05"));
  assert.ok(!isTimeKey("08:60"));
  assert.ok(!isTimeKey(""));
  assert.ok(!isTimeKey(null));
});

test("toTimeKey usa a hora local", () => {
  assert.equal(toTimeKey(new Date(2026, 10, 30, 7, 5, 59)), "07:05");
});

test("msUntilTime: até o horário de hoje no fuso local", () => {
  assert.equal(msUntilTime("08:00", new Date(2026, 10, 30, 7, 59, 30)), 30_000);
  assert.equal(msUntilTime("08:00", new Date(2026, 10, 30, 8, 0, 0)), 0);
});

test("formatDay: data no formato de cada idioma", () => {
  const short = { day: "numeric", month: "short", year: "numeric" } as const;
  assert.equal(formatDay("2026-11-23", "pt", short), "23 de nov. de 2026");
  assert.equal(formatDay("2026-11-23", "en", short), "Nov 23, 2026");
  assert.equal(formatDay("2026-11-23", "es", short), "23 nov 2026");
  assert.equal(formatDay("2026-11-23", "en", { weekday: "long", day: "numeric", month: "long" }), "Monday, November 23");
});

test("weekdayNames: de domingo a sábado em cada idioma", () => {
  assert.deepEqual(weekdayNames("pt", "narrow"), ["D", "S", "T", "Q", "Q", "S", "S"]);
  assert.deepEqual(weekdayNames("en", "narrow"), ["S", "M", "T", "W", "T", "F", "S"]);
  assert.deepEqual(weekdayNames("es", "narrow"), ["D", "L", "M", "X", "J", "V", "S"]);
  assert.equal(weekdayNames("pt", "long")[1], "segunda-feira");
  assert.equal(weekdayNames("en", "long")[0], "Sunday");
  assert.equal(weekdayNames("es", "long")[3], "miércoles");
});
