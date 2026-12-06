import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { buildSql, createJmdict, type Query } from "../src";

const XML = readFileSync(new URL("../fixtures/JMdict_e.xml", import.meta.url), "utf8");

export function fixtureBuild(statementBytes?: number) {
  return buildSql(XML.split("\n"), statementBytes);
}

export function fixtureQuery(builds = [fixtureBuild()]): Query {
  const database = new DatabaseSync(":memory:");
  for (const { load, swap } of builds) {
    for (const statement of [...load, ...swap]) database.exec(statement);
  }
  return async (sql, params) => database.prepare(sql).all(...params);
}

export function fixtureJmdict() {
  return createJmdict({ query: fixtureQuery() });
}
