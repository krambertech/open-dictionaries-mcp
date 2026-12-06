import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { buildSql, createLexin, type Query } from "../src/index.ts";

export const RELEASE = "2026-10-01";

export const FIXTURE_XML = readFileSync(
  fileURLToPath(new URL("../fixtures/swe_swe.xml", import.meta.url).href),
  "utf8",
);

export function fixtureBuild(statementBytes?: number) {
  return buildSql(FIXTURE_XML, RELEASE, statementBytes);
}

export function fixtureQuery(): Query {
  const database = new DatabaseSync(":memory:");
  const { load, swap } = fixtureBuild();
  for (const statement of [...load, ...swap]) database.exec(statement);
  return async (sql, params) => database.prepare(sql).all(...params);
}

export function fixtureLexin() {
  return createLexin({ query: fixtureQuery() });
}
