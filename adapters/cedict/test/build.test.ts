import { describe, expect, test } from "vitest";
import { buildSql, createCedict } from "../src/index.ts";
import { FIXTURE_LINES, fixtureBuild, fixtureQuery } from "./fixtures.ts";

const HEADER = "#! date=2026-12-06T07:40:29Z";

describe("CC-CEDICT build", () => {
  test("loads every line of the file and the release date from its header", () => {
    const build = fixtureBuild();

    expect(build.release).toBe("2026-12-06");
    expect(build.entryCount).toBe(
      FIXTURE_LINES.filter((line) => /^\S/.test(line) && !line.startsWith("#")).length,
    );
    expect(build.skipped).toEqual([]);
  });

  test("refuses a file with no release date", () => {
    expect(() => buildSql(["好 好 [hao3] /good/"])).toThrow("release");
  });

  test("skips a line it cannot read, or one with only classifiers, and names it", () => {
    const build = buildSql([
      HEADER,
      "not a line",
      "個 个 [ge4] /CL:個|个[ge4]/",
      "好 好 [hao3] /good/",
    ]);

    expect(build.entryCount).toBe(1);
    expect(build.skipped).toEqual([
      { line: "not a line", reason: "not a CC-CEDICT line" },
      { line: "個 个 [ge4] /CL:個|个[ge4]/", reason: "no definitions" },
    ]);
  });

  test("keeps every insert near the statement budget", async () => {
    const limit = 1_000;
    const build = fixtureBuild(limit);
    const inserts = build.load.filter((statement) => statement.startsWith("INSERT INTO"));

    expect(
      inserts.filter((statement) => statement.startsWith("INSERT INTO entry_next")).length,
    ).toBeGreaterThan(1);
    expect(
      inserts.filter((statement) => statement.startsWith("INSERT INTO form_next")).length,
    ).toBeGreaterThan(1);
    for (const statement of inserts.filter((insert) => insert.includes("),("))) {
      expect(new TextEncoder().encode(statement).length).toBeLessThan(limit + 600);
    }
    const small = createCedict({ query: fixtureQuery([build]) });
    expect((await small.lookup("学习", "full"))[0]?.headword).toBe("学习");
  });

  test("builds and indexes new tables, and swaps them in only at the end", () => {
    const build = fixtureBuild();
    const tables = build.load.map(
      (statement) =>
        /^(?:DROP TABLE IF EXISTS|CREATE TABLE|INSERT INTO) (\w+)/.exec(statement)?.[1],
    );

    expect(tables.every((table) => table === undefined || table.endsWith("_next"))).toBe(true);
    expect(build.load.at(-1)).toBe("CREATE INDEX form_text_20261206 ON form_next (text);");
    expect(build.swap.at(-1)).toBe("ALTER TABLE meta_next RENAME TO meta;");
  });

  test("replaces the served data when a second build is loaded on top", async () => {
    const refreshed = createCedict({ query: fixtureQuery([fixtureBuild(), fixtureBuild(2_000)]) });

    expect((await refreshed.lookup("好", "full")).map((entry) => entry.homonym)).toEqual([1, 2]);
  });
});
