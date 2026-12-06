import { describe, expect, test } from "vitest";
import { buildSql, EDITIONS, UNNAMED_FORM_LABEL } from "../src/index.ts";
import { fixtureBuild, fixtureLines, RELEASES } from "./fixtures.ts";

const SPANISH = EDITIONS.es;
const RELEASE = RELEASES.es;

function record(fields: Record<string, unknown>): string {
  return JSON.stringify({ lang_code: "es", pos: "noun", ...fields });
}

function entryRows(build: Awaited<ReturnType<typeof buildSql>>): string[] {
  return build.load.filter((statement) => statement.startsWith("INSERT INTO entry_next"));
}

function formRows(build: Awaited<ReturnType<typeof buildSql>>): string[] {
  return build.load
    .filter((statement) => statement.startsWith("INSERT INTO form_next"))
    .flatMap((statement) => [...statement.matchAll(/\('((?:[^']|'')*)',(\d+),'((?:[^']|'')*)'\)/g)])
    .map((match) => `${match[1]} -> ${match[2]} (${match[3]})`);
}

describe("Wiktionary build", () => {
  test.each([
    ["es", 11],
    ["de", 9],
    ["fr", 11],
  ] as const)(
    "stores one entry per %s section of the edition's own language and none for form-of pages",
    async (code, entries) => {
      const build = await fixtureBuild(code);
      const otherLanguage = fixtureLines(code).filter(
        (line) => (JSON.parse(line) as { lang_code: string }).lang_code !== code,
      );

      expect(otherLanguage.length).toBeGreaterThan(0);
      expect(build.entryCount).toBe(entries);
      expect(build.skipped).toEqual([]);
    },
  );

  test("keeps every insert near the statement budget", async () => {
    const build = await fixtureBuild("fr", 2_000);
    const inserts = build.load.filter((statement) => statement.startsWith("INSERT INTO"));

    expect(entryRows(build).length).toBeGreaterThan(1);
    for (const statement of inserts) {
      expect(new TextEncoder().encode(statement).length).toBeLessThan(100_000);
    }
    for (const statement of inserts.filter((insert) => insert.includes("),("))) {
      expect(new TextEncoder().encode(statement).length).toBeLessThan(2_100);
    }
  });

  test("cuts examples, then skips, a record too large for one D1 statement", async () => {
    const quote = { text: "x".repeat(20_000) };
    const long = record({
      word: "largo",
      senses: [{ glosses: ["a"], examples: [quote, quote, quote, quote, quote] }],
    });
    const huge = record({ word: "enorme", senses: [{ glosses: ["x".repeat(95_000)] }] });
    const build = await buildSql([long, huge], RELEASE, SPANISH);

    expect(build.entryCount).toBe(1);
    expect(build.trimmed).toEqual(["largo"]);
    expect(build.skipped).toEqual([{ word: "enorme", reason: "too large for one D1 statement" }]);
  });

  test("skips a record that does not match the expected shape and names it", async () => {
    const broken = record({ word: "roto", pos: undefined, senses: [{ glosses: ["x"] }] });
    const build = await buildSql([broken], RELEASE, SPANISH);

    expect(build.entryCount).toBe(0);
    expect(build.skipped).toEqual([{ word: "roto", reason: "pos" }]);
  });

  test("counts a sense with no definition when it numbers the senses after it", async () => {
    const build = await buildSql(
      [
        record({
          word: "nada",
          senses: [{ examples: [{ text: "sin definición" }] }, { glosses: ["algo"] }],
        }),
      ],
      RELEASE,
      SPANISH,
    );

    expect(entryRows(build)[0]).toContain('{"glosses":["algo"],"sense_index":"2"}');
  });

  test("numbers homonyms by the order of the word's sections", async () => {
    const build = await buildSql(
      [
        record({ word: "llama", senses: [{ glosses: ["a"], sense_index: "1" }] }),
        record({ word: "llama", pos: "verb", senses: [{ glosses: ["b"], sense_index: "4" }] }),
      ],
      RELEASE,
      SPANISH,
    );

    expect(entryRows(build).join("")).toMatch(/\(1,1,'.*\(2,2,'/);
  });

  test("keeps single-word forms and drops compound tenses", async () => {
    const build = await buildSql(
      [
        record({
          word: "lavar",
          pos: "verb",
          senses: [{ glosses: ["a"] }],
          forms: [
            { form: "lavo", tags: ["first-person", "singular", "indicative", "present"] },
            {
              form: "me lavé",
              tags: ["first-person", "singular", "indicative", "present", "perfect"],
            },
            {
              form: "he lavado",
              tags: ["first-person", "singular", "indicative", "present", "perfect"],
            },
          ],
        }),
      ],
      RELEASE,
      SPANISH,
    );

    expect(formRows(build)).toEqual([
      "lavar -> 1 ()",
      "lavo -> 1 (first-person singular present indicative)",
      "lavé -> 1 (first-person singular preterite indicative)",
    ]);
  });

  test("names a form-of page that no table lists after its own tags, or as a form", async () => {
    const build = await buildSql(
      [
        record({ word: "pez", senses: [{ glosses: ["a"] }] }),
        record({
          word: "peces",
          senses: [
            { glosses: ["plural de pez"], tags: ["form-of", "plural"], form_of: [{ word: "pez" }] },
          ],
        }),
        record({
          word: "pecesito",
          senses: [{ glosses: ["de pez"], tags: ["form-of"], form_of: [{ word: "pez" }] }],
        }),
        record({
          word: "nadie",
          senses: [{ glosses: ["de nada"], tags: ["form-of"], form_of: [{ word: "nada" }] }],
        }),
      ],
      RELEASE,
      SPANISH,
    );

    expect(build.entryCount).toBe(1);
    expect(formRows(build)).toEqual([
      "pez -> 1 ()",
      "peces -> 1 (plural)",
      `pecesito -> 1 (${UNNAMED_FORM_LABEL})`,
    ]);
  });

  test("builds and indexes new tables, and swaps them in only at the end", async () => {
    const build = await fixtureBuild("de");
    const tables = build.load.map(
      (statement) =>
        /^(?:DROP TABLE IF EXISTS|CREATE TABLE|INSERT INTO) (\w+)/.exec(statement)?.[1],
    );

    expect(tables.every((table) => table === undefined || table.endsWith("_next"))).toBe(true);
    expect(build.load.at(-1)).toMatch(
      /^CREATE INDEX form_text_20261101_[0-9a-f]{8} ON form_next \(text\);$/,
    );
    expect(build.load.some((statement) => statement.startsWith("DROP INDEX"))).toBe(false);
    expect(build.swap.at(-1)).toBe("ALTER TABLE meta_next RENAME TO meta;");
  });

  test("refuses a release that is not a date", async () => {
    await expect(buildSql([], "latest", SPANISH)).rejects.toThrow("YYYY-MM-DD");
  });
});
