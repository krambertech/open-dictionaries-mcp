import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import {
  buildSql,
  createWiktionary,
  EDITIONS,
  type EditionCode,
  type Query,
} from "../src/index.ts";

export const RELEASES: Record<EditionCode, string> = {
  fr: "2026-10-01",
  de: "2026-11-01",
  es: "2026-11-01",
};

export function fixtureLines(code: EditionCode): string[] {
  return readFileSync(
    fileURLToPath(new URL(`../fixtures/${code}wiktionary.jsonl`, import.meta.url).href),
    "utf8",
  )
    .split("\n")
    .filter((line) => line.length > 0);
}

export function fixtureBuild(code: EditionCode, statementBytes?: number) {
  return buildSql(fixtureLines(code), RELEASES[code], EDITIONS[code], statementBytes);
}

export async function fixtureQuery(code: EditionCode): Promise<Query> {
  const database = new DatabaseSync(":memory:");
  const { load, swap } = await fixtureBuild(code);
  for (const statement of [...load, ...swap]) database.exec(statement);
  return async (sql, params) => database.prepare(sql).all(...params);
}

export async function fixtureWiktionary(code: EditionCode) {
  return createWiktionary({ edition: code, query: await fixtureQuery(code) });
}
