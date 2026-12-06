import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { buildSql, createCedict, type Query } from "../src/index.ts";

export const FIXTURE_LINES = readFileSync(
  fileURLToPath(new URL("../fixtures/cedict_ts.u8", import.meta.url).href),
  "utf8",
).split("\n");

export function fixtureBuild(statementBytes?: number) {
  return buildSql(FIXTURE_LINES, statementBytes);
}

export function fixtureQuery(builds = [fixtureBuild()]): Query {
  const database = new DatabaseSync(":memory:");
  for (const { load, swap } of builds) {
    for (const statement of [...load, ...swap]) database.exec(statement);
  }
  return async (sql, params) => database.prepare(sql).all(...params);
}

export function fixtureCedict() {
  return createCedict({ query: fixtureQuery() });
}
