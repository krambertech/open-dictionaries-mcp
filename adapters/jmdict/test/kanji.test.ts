import { DictionaryUnavailable, Kanji, type KanjiDictionary } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { buildSql, createJmdict } from "../src";
import { fixtureBuild, fixtureJmdict, fixtureQuery, fixtureSources } from "./fixtures";

function kanjiOf(dictionary = fixtureJmdict()): KanjiDictionary {
  const kanji = dictionary.kanji;
  if (kanji === undefined) throw new Error("JMdict offers no kanji lookup.");
  return kanji;
}

const kanjidic = kanjiOf();

describe("KANJIDIC2 lookup", () => {
  test("describes a common kanji with its readings, meanings, grade, level, rank and credit", async () => {
    const [hi, ...rest] = await kanjidic.lookup(["日"]);

    expect(rest).toEqual([]);
    expect(Kanji.parse(hi)).toEqual({
      character: "日",
      onReadings: ["ニチ", "ジツ"],
      kunReadings: ["ひ", "-び", "-か"],
      nameReadings: [
        "あ",
        "あき",
        "いる",
        "く",
        "くさ",
        "こう",
        "す",
        "たち",
        "に",
        "にっ",
        "につ",
        "へ",
      ],
      meanings: ["day", "sun", "Japan", "counter for days"],
      strokeCount: 4,
      grade: 1,
      oldJlptLevel: 4,
      frequencyRank: 1,
      source: {
        name: "KANJIDIC2",
        publisher: "Electronic Dictionary Research and Development Group",
        dataset: "KANJIDIC2 2026-12-06",
        license: "CC BY-SA 4.0",
        url: "https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MKU65e5",
        retrievedAt: "2026-12-06",
        notice: expect.stringContaining("https://www.edrdg.org/wiki/index.php/KANJIDIC_Project"),
      },
    });
  });

  test("keeps every reading of a kanji with many, in the source's order and notation", async () => {
    const [sei] = await kanjidic.lookup(["生"]);

    expect(sei?.onReadings).toEqual(["セイ", "ショウ"]);
    expect(sei?.kunReadings).toHaveLength(18);
    expect(sei?.kunReadings.slice(0, 3)).toEqual(["い.きる", "い.かす", "い.ける"]);
    expect(sei?.kunReadings).toContain("なま-");
    expect(sei?.nameReadings).toHaveLength(25);
  });

  test("leaves out grade, level and rank when the source gives none", async () => {
    const [utsu, medaka] = await kanjidic.lookup(["鬱", "\u{29EDB}"]);

    expect(utsu).toMatchObject({ character: "鬱", grade: 8, strokeCount: 29 });
    expect(utsu).not.toHaveProperty("frequencyRank");
    expect(utsu).not.toHaveProperty("oldJlptLevel");
    expect(medaka).toMatchObject({
      character: "\u{29EDB}",
      onReadings: ["シン"],
      kunReadings: ["めいただき"],
      meanings: ["Japanese rice fish"],
      strokeCount: 23,
      source: { url: "https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MKU29edb" },
    });
    expect(medaka).not.toHaveProperty("grade");
  });

  test("shows English meanings only, and no codes or readings from other languages", async () => {
    const [hi] = await kanjidic.lookup(["日"]);
    const shown = JSON.stringify(hi);

    expect(hi?.meanings).not.toContain("jour");
    for (const hidden of ["ri4", "일", "Nhật", "3-3-1", "skip", "jis208"]) {
      expect(shown).not.toContain(hidden);
    }
  });

  test("keeps a compatibility ideograph apart from its unified kanji", async () => {
    const [compatibility, unified] = await kanjidic.lookup(["\uFA19", "\u795E"]);

    expect(compatibility).toMatchObject({ character: "\uFA19", grade: 10, meanings: ["spirit"] });
    expect(unified).toMatchObject({ character: "\u795E", grade: 3, frequencyRank: 347 });
  });

  test("answers in the order asked", async () => {
    const found = await kanjidic.lookup(["鬱", "日"]);
    expect(found.map((kanji) => kanji.character)).toEqual(["鬱", "日"]);
  });

  test("returns nothing for kana, Latin letters and kanji the file does not list", async () => {
    expect(await kanjidic.lookup(["ね", "こ", "A", "々"])).toEqual([]);
  });

  test("does not ask the database when there is nothing to look up", async () => {
    const asked: string[] = [];
    const counting = createJmdict({
      query: async (sql) => {
        asked.push(sql);
        return [];
      },
    });
    expect(await kanjiOf(counting).lookup([])).toEqual([]);
    expect(asked).toEqual([]);
  });

  test("reports KANJIDIC2 as unavailable when the database fails", async () => {
    const broken = createJmdict({
      query: async () => {
        throw new Error("D1_ERROR");
      },
    });
    await expect(kanjiOf(broken).lookup(["日"])).rejects.toThrow(DictionaryUnavailable);
  });

  test("reports KANJIDIC2 as unavailable before the kanji are loaded", async () => {
    const empty = createJmdict({ query: async () => [] });
    await expect(kanjiOf(empty).lookup(["日"])).rejects.toThrow(DictionaryUnavailable);
  });
});

describe("KANJIDIC2 build", () => {
  test("loads every kanji and the release date into the JMdict database", () => {
    const build = fixtureBuild();
    expect(build).toMatchObject({ kanjiRelease: "2026-12-06", kanjiCount: 6, skippedKanji: [] });
    expect(build.swap).toContain("ALTER TABLE kanji_next RENAME TO kanji;");
  });

  test("splits kanji rows across statements that stay under the size limit", async () => {
    const limit = 600;
    const largestRow = 1_100;
    const build = fixtureBuild(limit);
    const inserts = build.load.filter((statement) =>
      statement.startsWith("INSERT INTO kanji_next"),
    );

    expect(inserts.length).toBeGreaterThan(1);
    for (const statement of inserts) {
      expect(new TextEncoder().encode(statement).length).toBeLessThan(limit + largestRow);
    }
    const small = kanjiOf(createJmdict({ query: fixtureQuery([build]) }));
    expect((await small.lookup(["生"]))[0]?.kunReadings).toHaveLength(18);
  });

  test("skips a kanji that fails the schema, names it, and keeps the rest", async () => {
    const sources = fixtureSources();
    const build = buildSql({
      ...sources,
      kanjidic2: sources.kanjidic2.filter((line) => line !== "<stroke_count>29</stroke_count>"),
    });

    expect(build).toMatchObject({ kanjiCount: 5, skippedKanji: ["鬱"] });
    const served = kanjiOf(createJmdict({ query: fixtureQuery([build]) }));
    expect((await served.lookup(["鬱", "日"])).map((kanji) => kanji.character)).toEqual(["日"]);
  });

  test("refuses a KANJIDIC2 file without a creation date", () => {
    const sources = fixtureSources();
    expect(() =>
      buildSql({
        ...sources,
        kanjidic2: sources.kanjidic2.filter((line) => !line.startsWith("<date_of_creation>")),
      }),
    ).toThrow(/date_of_creation/);
  });

  test("replaces the served kanji when a second build is loaded on top", async () => {
    const refreshed = kanjiOf(
      createJmdict({ query: fixtureQuery([fixtureBuild(), fixtureBuild(2_000)]) }),
    );
    expect((await refreshed.lookup(["日", "鬱"])).map((kanji) => kanji.character)).toEqual([
      "日",
      "鬱",
    ]);
  });
});
