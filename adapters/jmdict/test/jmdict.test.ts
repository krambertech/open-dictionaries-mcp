import { DictionaryUnavailable } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createJmdict } from "../src";
import { fixtureBuild, fixtureJmdict, fixtureQuery } from "./fixtures";

const jmdict = fixtureJmdict();

describe("JMdict lookup", () => {
  test("returns a plain headword with its readings, senses and credit", async () => {
    const [entry, ...rest] = await jmdict.lookup("食べる", "full");

    expect(rest).toEqual([]);
    expect(entry).toMatchObject({
      id: "jmdict:1358280",
      headword: "食べる",
      homonym: 1,
      language: "ja",
      writings: [
        { text: "食べる", labels: [], common: true, priority: ["ichi1", "news2", "nf25"] },
      ],
      readings: [{ text: "たべる", common: true, readsWritings: true }],
    });
    expect(entry?.matchedForm).toBeUndefined();
    expect(entry?.senses.map((sense) => [sense.number, sense.definitions])).toEqual([
      ["1", ["to eat"]],
      ["2", ["to live on (e.g. a salary)", "to live off", "to subsist on"]],
    ]);
    expect(entry?.senses[0]?.partOfSpeech).toEqual(["Ichidan verb", "transitive verb"]);
    expect(entry?.source).toEqual({
      name: "JMdict",
      publisher: "Electronic Dictionary Research and Development Group",
      dataset: "JMdict_e 2026-12-05",
      license: "CC BY-SA 4.0",
      url: "https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MUJ%E9%A3%9F%E3%81%B9%E3%82%8B",
      retrievedAt: "2026-12-05",
      notice: expect.stringContaining("https://creativecommons.org/licenses/by-sa/4.0/"),
    });
  });

  test("finds a word by its reading", async () => {
    const [entry] = await jmdict.lookup("たべる", "full");
    expect(entry?.headword).toBe("食べる");
  });

  test("finds a word by a search-only form but does not show that form", async () => {
    const [entry] = await jmdict.lookup("喰べる", "full");
    expect(entry?.headword).toBe("食べる");
    expect(entry?.writings.map((writing) => writing.text)).toEqual(["食べる"]);
  });

  test("does not map inflected forms to their dictionary form yet", async () => {
    expect(await jmdict.lookup("食べた", "full")).toEqual([]);
  });

  test("returns homonyms most frequent first, by JMdict's frequency band", async () => {
    const entries = await jmdict.lookup("かみ", "full");
    expect(entries.map((entry) => [entry.headword, entry.homonym])).toEqual([
      ["紙", 1],
      ["神", 1],
      ["髪", 1],
    ]);
  });

  test("puts common words before less common ones that only have a news frequency band", async () => {
    const entries = await jmdict.lookup("こう", "full");
    expect(entries.map((entry) => entry.headword)).toEqual(["斯う", "国府"]);
  });

  test("credits EDRDG with the licence, the project, the CC license and the changes", async () => {
    const [entry] = await jmdict.lookup("食べる", "full");
    expect(entry?.source.notice).toContain("https://www.edrdg.org/edrdg/licence.html");
    expect(entry?.source.notice).toContain(
      "https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project",
    );
    expect(entry?.source.notice).toContain("Adapted:");
  });

  test("keeps restrictions on readings and senses", async () => {
    const [ichiji] = await jmdict.lookup("一時", "full");
    expect(ichiji?.readings.filter((reading) => reading.appliesTo !== undefined)).not.toEqual([]);

    const [hane] = await jmdict.lookup("羽", "full");
    expect(hane?.senses.some((sense) => sense.restrictedTo !== undefined)).toBe(true);
  });

  test("marks a reading that is not a reading of the kanji", async () => {
    const [darui] = await jmdict.lookup("だるい", "full");
    expect(darui?.readings.find((reading) => reading.text === "ダルい")?.readsWritings).toBe(false);
    expect(darui?.readings.find((reading) => reading.text === "だるい")?.readsWritings).toBe(true);
  });

  test("labels subject fields as domains and keeps explanations as glosses", async () => {
    const [akuma] = await jmdict.lookup("悪魔", "full");
    expect(akuma?.senses[2]).toMatchObject({
      domains: ["Buddhism"],
      definitions: ["Māra", "evil spirits or forces that hinder one's path to enlightenment"],
    });
  });

  test("marks a literal gloss", async () => {
    const [nekojita] = await jmdict.lookup("猫舌", "full");
    expect(nekojita?.senses[0]?.definitions).toContain("cat tongue (literally)");
  });

  test("returns nothing for a word JMdict does not have", async () => {
    expect(await jmdict.lookup("ふがふがふが", "full")).toEqual([]);
  });

  test("reports the dictionary as unavailable when the database fails", async () => {
    const broken = createJmdict({
      query: async () => {
        throw new Error("D1_ERROR");
      },
    });
    await expect(broken.lookup("食べる", "full")).rejects.toThrow(DictionaryUnavailable);
  });

  test("reports the dictionary as unavailable before the data is loaded", async () => {
    const empty = createJmdict({ query: async () => [] });
    await expect(empty.lookup("食べる", "full")).rejects.toThrow(DictionaryUnavailable);
  });
});

describe("JMdict build", () => {
  test("loads every entry and the release date from the file", () => {
    const build = fixtureBuild();
    expect(build.release).toBe("2026-12-05");
    expect(build.entryCount).toBe(22);
  });

  test("splits rows across statements that stay under the size limit", async () => {
    const limit = 8_000;
    const build = fixtureBuild(limit);
    const inserts = build.load.filter((statement) =>
      /^INSERT INTO (entry|form)_next /.test(statement),
    );
    const statementOverhead = 100;

    expect(
      inserts.filter((statement) => statement.startsWith("INSERT INTO entry_next")).length,
    ).toBeGreaterThan(1);
    for (const statement of inserts) {
      expect(new TextEncoder().encode(statement).length).toBeLessThan(limit + statementOverhead);
    }
    const small = createJmdict({ query: fixtureQuery([build]) });
    expect((await small.lookup("食べる", "full"))[0]?.headword).toBe("食べる");
  });

  test("replaces the served data when a second build is loaded on top", async () => {
    const refreshed = createJmdict({ query: fixtureQuery([fixtureBuild(), fixtureBuild(2_000)]) });
    expect((await refreshed.lookup("かみ", "full")).map((entry) => entry.headword)).toEqual([
      "紙",
      "神",
      "髪",
    ]);
  });
});
