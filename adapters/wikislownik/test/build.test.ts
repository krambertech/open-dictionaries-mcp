import { describe, expect, test } from "vitest";
import { buildSql, cleanForm } from "../src/index.ts";
import { FIXTURE_LINES, fixtureBuild, RELEASE } from "./fixtures.ts";

function record(fields: Record<string, unknown>): string {
  return JSON.stringify({ lang_code: "pl", pos: "noun", ...fields });
}

function homonymsOf(build: Awaited<ReturnType<typeof buildSql>>): number[] {
  return build.load
    .filter((statement) => statement.startsWith("INSERT INTO entry_next"))
    .flatMap((statement) =>
      [...statement.matchAll(/\(\d+,(\d+),'/g)].map((match) => Number(match[1])),
    );
}

describe("Wikisłownik build", () => {
  test("loads one entry per Polish record and none for other languages", async () => {
    const build = await fixtureBuild();

    expect(build.release).toBe("2026-10-01");
    expect(build.entryCount).toBe(FIXTURE_LINES.length - 1);
    expect(build.skipped).toEqual([]);
  });

  test("keeps every insert near the statement budget", async () => {
    const build = await fixtureBuild(2_000);
    const inserts = build.load.filter((statement) => statement.startsWith("INSERT INTO"));
    const sizes = inserts.map((statement) => new TextEncoder().encode(statement).length);
    const entryRows = inserts.filter((statement) => statement.startsWith("INSERT INTO entry_next"));

    expect(
      inserts.filter((statement) => statement.startsWith("INSERT INTO form_next")).length,
    ).toBeGreaterThan(1);
    expect(entryRows.length).toBeGreaterThan(1);
    for (const size of sizes) expect(size).toBeLessThan(100_000);
    for (const statement of inserts.filter((insert) => insert.includes("),(")))
      expect(new TextEncoder().encode(statement).length).toBeLessThan(2_100);
  });

  test("skips a record too large for one D1 statement and names it", async () => {
    const huge = record({
      word: "ogromny",
      senses: [{ glosses: ["x".repeat(95_000)], sense_index: "1.1" }],
    });
    const build = await buildSql([huge, ...FIXTURE_LINES], RELEASE);

    expect(build.entryCount).toBe(FIXTURE_LINES.length - 1);
    expect(build.skipped).toEqual([{ word: "ogromny", reason: expect.stringMatching(/bytes/) }]);
  });

  test("skips a record that does not match the expected shape and names it", async () => {
    const broken = record({ word: "zepsuty", pos: undefined, senses: [{ glosses: ["x"] }] });
    const build = await buildSql([broken, ...FIXTURE_LINES], RELEASE);

    expect(build.entryCount).toBe(FIXTURE_LINES.length - 1);
    expect(build.skipped).toEqual([{ word: "zepsuty", reason: "pos" }]);
  });

  test("numbers homonyms the way Wikisłownik numbers its sections", async () => {
    const build = await buildSql(
      [
        record({ word: "zamek", senses: [{ glosses: ["a"], sense_index: "1.1" }] }),
        record({ word: "zamek", senses: [{ glosses: ["b"], sense_index: "3.1" }] }),
        record({ word: "zamek", senses: [{ glosses: ["c"] }] }),
      ],
      RELEASE,
    );

    expect(homonymsOf(build)).toEqual([1, 3, 4]);
  });

  test("builds and indexes new tables, and swaps them in only at the end", async () => {
    const build = await fixtureBuild();
    const tables = build.load.map(
      (statement) =>
        /^(?:DROP TABLE IF EXISTS|CREATE TABLE|INSERT INTO) (\w+)/.exec(statement)?.[1],
    );

    expect(tables.every((table) => table === undefined || table.endsWith("_next"))).toBe(true);
    expect(build.load.at(-1)).toBe("CREATE INDEX form_text_20261001 ON form_next (text);");
    expect(build.swap.at(-1)).toBe("ALTER TABLE meta_next RENAME TO meta;");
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
    ["(tylko po „ku”) Krakowu", ["Krakowu"]],
    ["(brak)", []],
    ["—", []],
    ["będę czytał", ["będę czytał"]],
  ])("reads the form %s as %j", (form, texts) => {
    expect(cleanForm(form)).toEqual(texts);
  });
});
