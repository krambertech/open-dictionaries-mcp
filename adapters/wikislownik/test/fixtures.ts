import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { buildSql, createWikislownik, type Query } from "../src/index.ts";

export const RELEASE = "2026-10-01";

export const FIXTURE_LINES = readFileSync(
  fileURLToPath(new URL("../fixtures/plwiktionary.jsonl", import.meta.url).href),
  "utf8",
)
  .split("\n")
  .filter((line) => line.length > 0);

export function fixtureBuild(statementBytes?: number) {
  return buildSql(FIXTURE_LINES, RELEASE, statementBytes);
}

export async function fixtureQuery(): Promise<Query> {
  const database = new DatabaseSync(":memory:");
  const { load, swap } = await fixtureBuild();
  for (const statement of [...load, ...swap]) database.exec(statement);
  return async (sql, params) => database.prepare(sql).all(...params);
}

export async function fixtureWikislownik() {
  return createWikislownik({ query: await fixtureQuery() });
}
