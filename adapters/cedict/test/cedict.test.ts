import { DictionaryUnavailable } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createCedict, withToneMarks } from "../src/index.ts";
import { fixtureCedict } from "./fixtures.ts";

const cedict = fixtureCedict();

async function headwordsAndReadings(query: string) {
  return (await cedict.lookup(query, "full")).map((entry) => [
    entry.headword,
    entry.readings[0]?.text,
  ]);
}

describe("CC-CEDICT lookup", () => {
  test("finds a word by its simplified form, with both writings, the pinyin and the credit", async () => {
    const [entry, ...rest] = await cedict.lookup("学习", "full");

    expect(rest).toEqual([]);
    expect(entry).toEqual({
      id: "cedict:學習:学习:xue2 xi2",
      headword: "学习",
      homonym: 1,
      language: "zh",
      writings: [
        { text: "学习", labels: ["simplified"], common: false, priority: [] },
        { text: "學習", labels: ["traditional"], common: false, priority: [] },
      ],
      readings: [
        { text: "xué xí", labels: ["xue2 xi2"], common: false, priority: [], readsWritings: true },
      ],
      senses: [
        {
          number: "1",
          definitions: ["to learn; to study"],
          partOfSpeech: [],
          register: [],
          domains: [],
          notes: [],
          examples: [],
          synonyms: [],
          translations: [],
        },
      ],
      source: {
        name: "CC-CEDICT",
        publisher: "MDBG and the CC-CEDICT editors",
        dataset: "CC-CEDICT 2026-12-06",
        license: "CC BY-SA 4.0",
        url: "https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E5%AD%A6%E4%B9%A0",
        retrievedAt: "2026-12-06",
        notice: expect.stringContaining("https://creativecommons.org/licenses/by-sa/4.0/"),
      },
    });
  });

  test("finds a word by its traditional form and names the form it matched", async () => {
    const [entry, ...rest] = await cedict.lookup("學習", "full");

    expect(rest).toEqual([]);
    expect(entry?.headword).toBe("学习");
    expect(entry?.matchedForm).toEqual({ form: "學習", label: "the traditional form" });
  });

  test("labels one writing as both forms when simplified and traditional are the same", async () => {
    const [entry] = await cedict.lookup("你好", "full");

    expect(entry?.writings).toEqual([
      { text: "你好", labels: ["simplified", "traditional"], common: false, priority: [] },
    ]);
    expect(entry?.matchedForm).toBeUndefined();
  });

  test.each(["xué xí", "xue2 xi2", "xue2xi2", "xuéxí", "Xué Xí"])(
    "finds a word by pinyin with tones written as %s",
    async (query) => {
      const [entry, ...rest] = await cedict.lookup(query, "full");

      expect(rest).toEqual([]);
      expect(entry?.headword).toBe("学习");
      expect(entry?.matchedForm).toEqual({ form: query, label: "the pinyin" });
    },
  );

  test("finds a word by pinyin without tones", async () => {
    const [entry] = await cedict.lookup("xuexi", "full");

    expect(entry?.headword).toBe("学习");
    expect(entry?.matchedForm).toEqual({ form: "xuexi", label: "the pinyin, without tones," });
  });

  test("matches only the reading with the tone given", async () => {
    expect(await headwordsAndReadings("hǎo")).toEqual([["好", "hǎo"]]);
    expect(await headwordsAndReadings("hao4")).toEqual([["好", "hào"]]);
  });

  test("returns every reading of a character with several, the one with the most senses first", async () => {
    const entries = await cedict.lookup("行", "full");

    expect(entries.map((entry) => [entry.homonym, entry.readings[0]?.text])).toEqual([
      [3, "xíng"],
      [1, "háng"],
      [2, "héng"],
    ]);
    expect(entries[0]?.senses[0]?.definitions).toEqual(["(bound form) to walk; to go; to travel"]);
  });

  test("returns every entry whose simplified form is the query, whatever its traditional form", async () => {
    const entries = await cedict.lookup("后", "full");

    expect(
      entries.map((entry) => [entry.homonym, entry.writings.map((writing) => writing.text)]),
    ).toEqual([
      [3, ["后", "後"]],
      [2, ["后"]],
      [1, ["后"]],
    ]);
    expect(entries[0]?.senses[0]?.definitions).toEqual(["back"]);
    expect(entries.every((entry) => entry.matchedForm === undefined)).toBe(true);
  });

  test("puts entries whose simplified form matches before those whose traditional form matches", async () => {
    const entries = await cedict.lookup("著", "full");

    expect(entries.map((entry) => [entry.headword, entry.matchedForm?.label])).toEqual([
      ["著", undefined],
      ["著", undefined],
      ["着", "the traditional form"],
      ["着", "the traditional form"],
      ["着", "the traditional form"],
      ["着", "the traditional form"],
    ]);
  });

  test("returns every tone for pinyin without tones", async () => {
    expect(await headwordsAndReadings("hao")).toEqual([
      ["好", "hǎo"],
      ["好", "hào"],
    ]);
    expect(await headwordsAndReadings("huar")).toEqual([["花儿", "huār"]]);
  });

  test("matches only the neutral-tone reading when the query gives tone 5", async () => {
    expect(await headwordsAndReadings("en5")).toEqual([["嗯", "en"]]);
  });

  test("reads a breve typed instead of a caron as the third tone", async () => {
    expect(await headwordsAndReadings("hăo")).toEqual([["好", "hǎo"]]);
  });

  test("finds a word by its Taiwan pronunciation", async () => {
    const [entry] = await cedict.lookup("zhòng tīng", "full");

    expect(entry?.headword).toBe("中听");
    expect(entry?.matchedForm).toEqual({ form: "zhòng tīng", label: "the pinyin" });
  });

  test("finds ü written as ü, v or u:", async () => {
    for (const query of ["nǚ ér", "nv3 er2", "nu:3er2", "nü3 er2"]) {
      expect((await cedict.lookup(query, "full"))[0]?.headword).toBe("女儿");
    }
    expect(await headwordsAndReadings("lü4")).toEqual([["绿", "lǜ"]]);
  });

  test("finds a proper noun by lower-case pinyin", async () => {
    expect(await headwordsAndReadings("beijing")).toEqual([["北京", "Běi jīng"]]);
  });

  test("finds a word with a neutral tone by tone marks, which leave the neutral tone unmarked", async () => {
    const [entry] = await cedict.lookup("māma", "full");

    expect(entry?.headword).toBe("妈妈");
    expect(entry?.readings[0]?.text).toBe("mā ma");
  });

  test("moves classifiers into the notes of the sense before them", async () => {
    const [mama] = await cedict.lookup("妈妈", "full");
    const di = (await cedict.lookup("地", "full")).find((entry) => entry.homonym === 2);

    expect(mama?.senses.map((sense) => sense.definitions[0])).toEqual(["mama", "mommy", "mother"]);
    expect(mama?.senses[2]?.notes).toEqual(["classifiers: 個|个[ge4], 位[wei4]"]);
    expect(di?.senses.at(-1)).toMatchObject({
      definitions: ["land"],
      notes: ["classifiers: 片[pian4]"],
    });
  });

  test("shows a Taiwan pronunciation as a second reading, not as a sense", async () => {
    const [entry] = await cedict.lookup("中听", "full");

    expect(entry?.readings.map((reading) => [reading.text, reading.labels])).toEqual([
      ["zhōng tīng", ["zhong1 ting1"]],
      ["zhòng tīng", ["zhong4 ting1", "Taiwan"]],
    ]);
    expect(entry?.senses).toHaveLength(3);
    const [chin] = await cedict.lookup("下颏", "full");
    expect(chin?.readings[1]?.text).toBe("xiàhái");
  });

  test("keeps a Taiwan pronunciation inside a definition as written", async () => {
    const chang = (await cedict.lookup("长", "full")).find(
      (entry) => entry.readings[0]?.text === "cháng",
    );

    expect(chang?.senses.at(-1)?.definitions).toEqual([
      "(literary) surplus; spare (Taiwan pr. [zhang4])",
    ]);
  });

  test("finds a headword written with Latin letters", async () => {
    expect(await headwordsAndReadings("T恤")).toEqual([["T恤", "T xù"]]);
  });

  test("returns nothing for a word CC-CEDICT does not have", async () => {
    expect(await cedict.lookup("电脑", "full")).toEqual([]);
    expect(await cedict.lookup("xyzzy", "full")).toEqual([]);
  });

  test("returns the same senses at the learner level", async () => {
    expect(await cedict.lookup("好", "learner")).toEqual(await cedict.lookup("好", "full"));
  });

  test("reports the dictionary as unavailable when the database fails", async () => {
    const broken = createCedict({
      query: async () => {
        throw new Error("D1_ERROR");
      },
    });
    await expect(broken.lookup("好", "full")).rejects.toThrow(DictionaryUnavailable);
  });

  test("reports the dictionary as unavailable before the data is loaded", async () => {
    const empty = createCedict({ query: async () => [] });
    await expect(empty.lookup("好", "full")).rejects.toThrow(DictionaryUnavailable);
  });
});

describe("pinyin with tone marks", () => {
  test.each([
    ["ni3 hao3", "nǐ hǎo"],
    ["Bei3 jing1", "Běi jīng"],
    ["nu:3 er2", "nǚ ér"],
    ["hua1 r5", "huār"],
    ["ma1 ma5", "mā ma"],
    ["gui4", "guì"],
    ["liu4", "liù"],
    ["lou2", "lóu"],
    ["lu:e4", "lüè"],
    ["m2", "ḿ"],
    ["xia4hai2", "xiàhái"],
    ["Zhen1 · Ao4 si1 ting1", "Zhēn · Ào sī tīng"],
    ["san1 C", "sān C"],
  ])("writes %s as %s", (numbered, marked) => {
    expect(withToneMarks(numbered)).toBe(marked);
  });
});
