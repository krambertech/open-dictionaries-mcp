import { DatabaseSync } from "node:sqlite";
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

  test("fills new tables, and swaps them in and indexes them only at the end", () => {
    const build = fixtureBuild();
    const tables = build.load.map(
      (statement) => /^(?:DROP \w+ IF EXISTS|CREATE \w+|INSERT INTO) (\w+)/.exec(statement)?.[1],
    );

    expect(tables.every((table) => table?.endsWith("_next"))).toBe(true);
    expect(build.swap.at(-1)).toBe("CREATE INDEX form_text ON form (text);");
  });

  test("keeps the served form table indexed while the same release loads again", () => {
    const database = new DatabaseSync(":memory:");
    const { load, swap } = fixtureBuild();
    const plan = () =>
      JSON.stringify(
        database.prepare("EXPLAIN QUERY PLAN SELECT id FROM form WHERE text = ?").all("好"),
      );
    for (const statement of [...load, ...swap]) database.exec(statement);
    for (const statement of load) database.exec(statement);
    expect(plan()).toContain("form_text");
    for (const statement of swap) database.exec(statement);
    expect(plan()).toContain("form_text");
  });

  test("finds by pinyin an entry whose pinyin has numerals or a colon between words", async () => {
    const build = buildSql([
      HEADER,
      "21三體綜合症 21三体综合症 [21 san1 ti3 zong1 he2 zheng4] /trisomy; Down's syndrome/",
      "毛澤東：鮮為人知的故事 毛泽东：鲜为人知的故事 [Mao2 Ze2 dong1 : Xian1 wei2 ren2 zhi1 de5 Gu4 shi5] /Mao: The Unknown Story/",
    ]);
    const small = createCedict({ query: fixtureQuery([build]) });

    expect((await small.lookup("sān tǐ zōng hé zhèng", "full"))[0]?.headword).toBe("21三体综合症");
    expect((await small.lookup("Mao Zedong xianweirenzhi de gushi", "full"))[0]?.headword).toBe(
      "毛泽东：鲜为人知的故事",
    );
  });

  test("replaces the served data when a second build is loaded on top", async () => {
    const refreshed = createCedict({ query: fixtureQuery([fixtureBuild(), fixtureBuild(2_000)]) });

    expect((await refreshed.lookup("好", "full")).map((entry) => entry.homonym)).toEqual([1, 2]);
  });
});
