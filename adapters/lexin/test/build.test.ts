import { describe, expect, test } from "vitest";
import { buildSql } from "../src/index.ts";
import { FIXTURE_XML, fixtureBuild, RELEASE } from "./fixtures.ts";

const ARTICLES = FIXTURE_XML.match(/<Article\b/g)?.length ?? 0;

function article(value: string, variant: string, body = ""): string {
  return `<Article ArticleID="1" Sortkey="${value}"><Lemma Type="subst." Value="${value}" Variant="${variant}">${body}<Lexeme Lexemeno="∙"><Definition>x</Definition></Lexeme></Lemma></Article>`;
}

function homonymsOf(build: ReturnType<typeof buildSql>): number[] {
  return build.load
    .filter((statement) => statement.startsWith("INSERT INTO entry_next"))
    .flatMap((statement) =>
      [...statement.matchAll(/\(\d+,(\d+),'/g)].map((match) => Number(match[1])),
    );
}

describe("Lexin build", () => {
  test("loads every article with a sense, and leaves out the cross-reference articles", () => {
    const build = fixtureBuild();

    expect(build.release).toBe(RELEASE);
    expect(build.referenceCount).toBe(3);
    expect(build.entryCount).toBe(ARTICLES - 3);
    expect(build.skipped).toEqual([]);
  });

  test("stores no audio file, picture, animation or theme", () => {
    const sql = fixtureBuild().load.join("\n");

    expect(sql).not.toMatch(/\.mp3|\.swf|Tema|Norlexin/);
  });

  test("keeps every insert of several rows within the statement budget", () => {
    const budget = 2_000;
    const build = fixtureBuild(budget);
    const inserts = build.load.filter((statement) => statement.startsWith("INSERT INTO"));

    expect(
      inserts.filter((statement) => statement.startsWith("INSERT INTO entry_next")).length,
    ).toBeGreaterThan(1);
    expect(
      inserts.filter((statement) => statement.startsWith("INSERT INTO form_next")).length,
    ).toBeGreaterThan(1);
    for (const statement of inserts.filter((insert) => insert.includes("),(")))
      expect(new TextEncoder().encode(statement).length).toBeLessThanOrEqual(budget);
  });

  test("skips an article that does not parse and names it", () => {
    const broken = `<Article><Lemma Value="trasig" Type="subst."><Lexeme></Lemma></Article>`;
    const build = buildSql(`${broken}\n${FIXTURE_XML}`, RELEASE);

    expect(build.entryCount).toBe(ARTICLES - 3);
    expect(build.skipped).toEqual([
      { word: "trasig", reason: expect.stringMatching(/Unexpected/) },
    ]);
  });

  test("numbers homonyms by Lexin's variant, and gives an unnumbered duplicate the next number", () => {
    const build = buildSql(
      [article("ord", "1"), article("ord", "2"), article("ny", ""), article("ny", "")].join("\n"),
      RELEASE,
    );

    expect(homonymsOf(build)).toEqual([1, 2, 1, 2]);
  });

  test("builds and indexes new tables, and swaps them in only at the end", () => {
    const build = fixtureBuild();
    const tables = build.load.map(
      (statement) =>
        /^(?:DROP TABLE IF EXISTS|CREATE TABLE|INSERT INTO) (\w+)/.exec(statement)?.[1],
    );

    expect(tables.every((table) => table === undefined || table.endsWith("_next"))).toBe(true);
    expect(build.load.at(-1)).toBe("CREATE INDEX form_text_20261001 ON form_next (text);");
    expect(build.swap.at(-1)).toBe("ALTER TABLE meta_next RENAME TO meta;");
  });

  test("refuses a release that is not a date", () => {
    expect(() => buildSql(FIXTURE_XML, "latest")).toThrow("YYYY-MM-DD");
  });
});
