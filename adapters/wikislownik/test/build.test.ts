import { describe, expect, test } from "vitest";
import { buildSql, cleanForm } from "../src/index.ts";
import { FIXTURE_LINES, fixtureBuild } from "./fixtures.ts";

describe("Wikisłownik build", () => {
  test("loads one entry per Polish record and none for other languages", async () => {
    const build = await fixtureBuild();

    expect(build.release).toBe("2026-10-01");
    expect(build.entryCount).toBe(FIXTURE_LINES.length - 1);
  });

  test("keeps every statement under the size D1 accepts", async () => {
    const build = await fixtureBuild(2_000);
    const inserts = build.load.filter((statement) => statement.startsWith("INSERT INTO form_next"));

    expect(inserts.length).toBeGreaterThan(1);
    for (const statement of inserts)
      expect(new TextEncoder().encode(statement).length).toBeLessThan(2_400);
  });

  test("builds into new tables and swaps them in only at the end", async () => {
    const build = await fixtureBuild();

    const tables = build.load.map(
      (statement) =>
        /^(?:DROP TABLE IF EXISTS|CREATE TABLE|INSERT INTO) (\w+)/.exec(statement)?.[1],
    );

    expect(tables.every((table) => table?.endsWith("_next"))).toBe(true);
    expect(build.swap.at(-1)).toBe("CREATE INDEX form_text ON form (text);");
  });

  test("refuses a release that is not a date", async () => {
    await expect(buildSql(FIXTURE_LINES, "latest")).rejects.toThrow("YYYY-MM-DD");
  });

  test.each([
    ["kota", ["kota"]],
    ["jestem / -(e)m", ["jestem"]],
    ["pecet, peceta", ["pecet", "peceta"]],
    ["cieścia albo ćcia, także tścia", ["cieścia", "ćcia", "tścia"]],
    ["hamburgery^([potrzebne źródło])", ["hamburgery"]],
    ["będę czytał", ["będę czytał"]],
  ])("reads the form %s as %j", (form, texts) => {
    expect(cleanForm(form)).toEqual(texts);
  });
});
