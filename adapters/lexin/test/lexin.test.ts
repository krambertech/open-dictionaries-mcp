import { DictionaryUnavailable, Entry } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createLexin } from "../src/index.ts";
import { fixtureLexin } from "./fixtures.ts";

function allText(entries: Entry[]): string {
  return JSON.stringify(entries);
}

describe("Lexin lookup", () => {
  test("returns hus with the definition, forms, compounds, expressions and examples Lexin shows", async () => {
    const [entry, ...rest] = await fixtureLexin().lookup("hus", "full");

    expect(rest).toEqual([]);
    expect(Entry.parse(entry)).toEqual(entry);
    expect(entry).toMatchObject({ id: "lexin:hus:1", headword: "hus", homonym: 1, language: "sv" });
    expect(entry?.matchedForm).toBeUndefined();
    expect(entry?.senses).toHaveLength(1);
    expect(entry?.senses[0]).toMatchObject({
      number: "1",
      definitions: ["byggnad där människor bor, arbetar eller förvarar saker"],
      partOfSpeech: ["noun"],
    });
    expect(entry?.senses[0]?.examples.map((example) => example.text)).toEqual([
      "huset behövde renoveras",
      "de ska sälja lägenheten och köpa hus",
    ]);
    expect(entry?.senses[0]?.notes).toEqual(
      expect.arrayContaining([
        "Pronunciation: [hu:s]",
        "Forms: huset, hus, husen",
        "Compounds: enfamiljshus, fritidshus, radhus, sjukhus, stenhus, tvåvåningshus, varuhus, växthus",
        "Expression: fullt hus – utsålt",
      ]),
    );
  });

  test("leaves out audio, pictures and theme links", async () => {
    const entries = await fixtureLexin().lookup("hus", "full");

    expect(allText(entries)).not.toMatch(/\.mp3|\.swf|page=9|Tema|10:20/);
  });

  test("finds springer from the past tense sprang and names the form", async () => {
    const [entry, ...rest] = await fixtureLexin().lookup("sprang", "full");

    expect(rest).toEqual([]);
    expect(entry?.headword).toBe("springer");
    expect(entry?.matchedForm).toEqual({ form: "sprang", label: "past tense" });
    expect(entry?.senses[0]?.partOfSpeech).toEqual(["verb"]);
    expect(entry?.senses[0]?.notes).toContain(
      "Forms: att springa, sprang, har sprungit, är sprungen, spring!",
    );
  });

  test("returns the three homonyms of fil in Lexin's order, each with its own senses", async () => {
    const entries = await fixtureLexin().lookup("fil", "full");

    expect(entries.map((entry) => [entry.id, entry.homonym])).toEqual([
      ["lexin:fil:1", 1],
      ["lexin:fil:2", 2],
      ["lexin:fil:3", 3],
    ]);
    expect(entries[1]?.senses.map((sense) => sense.number)).toEqual(["1", "2", "3"]);
    expect(entries[1]?.senses[0]?.definitions).toEqual(["körbana, körfält"]);
    expect(entries[2]?.senses[0]?.definitions).toEqual(["surmjölk, filmjölk"]);
  });

  test("finds only the verb homonym of går from gick", async () => {
    const entries = await fixtureLexin().lookup("gick", "full");

    expect(entries.map((entry) => [entry.headword, entry.homonym])).toEqual([["går", 2]]);
    expect(entries[0]?.matchedForm).toEqual({ form: "gick", label: "past tense" });
  });

  test("finds every entry that lists bättre as a form, in Lexin's order", async () => {
    const entries = await fixtureLexin().lookup("bättre", "full");

    expect(entries.map((entry) => [entry.headword, entry.homonym])).toEqual([
      ["bra", 1],
      ["bra", 2],
      ["god", 1],
    ]);
    expect(entries[0]?.matchedForm).toEqual({ form: "bättre", label: "comparative" });
    expect(entries[2]?.matchedForm).toEqual({ form: "bättre", label: "an inflected form" });
  });

  test("names a genitive form, and matches a capitalised query in lower case", async () => {
    const [entry] = await fixtureLexin().lookup("Husets", "full");

    expect(entry?.headword).toBe("hus");
    expect(entry?.matchedForm).toEqual({ form: "husets", label: "genitive definite singular" });
  });

  test("finds acne from the spelling akne and lists both spellings", async () => {
    const [entry, ...rest] = await fixtureLexin().lookup("akne", "full");

    expect(rest).toEqual([]);
    expect(entry?.headword).toBe("acne");
    expect(entry?.matchedForm).toEqual({ form: "akne", label: "a spelling variant" });
    expect(entry?.writings.map((writing) => writing.text)).toEqual(["acne", "akne"]);
    expect(entry?.senses[0]?.notes).toContain("Forms: acnen (aknen), –, –");
  });

  test("finds what an abbreviation stands for, not the cross-reference entries", async () => {
    const entries = await fixtureLexin().lookup("AD", "full");

    expect(entries.map((entry) => entry.headword)).toEqual(["Arbetsdomstolen", "art director"]);
    expect(entries[0]?.senses[0]?.partOfSpeech).toEqual(["proper noun"]);
    expect(entries[0]?.senses[0]?.notes).toContain("Abbreviation: AD");
    expect(entries.map((entry) => entry.matchedForm?.label)).toEqual([
      "an abbreviation",
      "an abbreviation",
    ]);
  });

  test("finds herr from hr, which only a cross-reference article names", async () => {
    const entries = await fixtureLexin().lookup("hr", "full");

    expect(entries.map((entry) => entry.headword)).toEqual(["herr"]);
    expect(entries[0]?.matchedForm).toEqual({ form: "hr", label: "another form" });
  });

  test("finds budkavle from budkavel, without Lexin's compound bar", async () => {
    const entries = await fixtureLexin().lookup("budkavel", "full");

    expect(entries.map((entry) => entry.headword)).toEqual(["budkavle"]);
    expect(allText(entries)).not.toContain("|");
  });

  test("names a form once when Lexin lists it under several inflections", async () => {
    const entries = await fixtureLexin().lookup("karakteristiska", "full");

    expect(entries[0]?.matchedForm).toEqual({
      form: "karakteristiska",
      label: "definite or plural",
    });
  });

  test("lists the headword first, then entries that list it as a compound", async () => {
    const entries = await fixtureLexin().lookup("aktiebolag", "full");

    expect(entries.map((entry) => entry.headword)).toEqual(["aktiebolag", "bolag"]);
    expect(entries[0]?.matchedForm).toBeUndefined();
    expect(entries[1]?.matchedForm).toEqual({ form: "aktiebolag", label: "a compound" });
  });

  test("shows a sub-sense with its qualifier and its own examples", async () => {
    const [entry] = await fixtureLexin().lookup("absolutism", "full");

    expect(entry?.senses.map((sense) => [sense.number, sense.definitions])).toEqual([
      ["1", ["det att aldrig dricka alkohol, helnykterhet"]],
      ["1.1", ["(även) envälde"]],
    ]);
    expect(entry?.senses[1]?.examples.map((example) => example.text)).toEqual([
      "den franska absolutismen på 1600-talet",
    ]);
  });

  test("uses Lexin's description when a sense has no definition, and keeps style labels", async () => {
    const [entry] = await fixtureLexin().lookup("ack", "full");

    expect(entry?.senses[0]).toMatchObject({
      definitions: ["utrop av sorg (eller glädje)"],
      partOfSpeech: ["interjection"],
      register: ["högtidligt"],
    });
  });

  test("keeps constructions, explanations and opposites as notes", async () => {
    const [abdikerar] = await fixtureLexin().lookup("abdikerar", "full");
    const [adoption] = await fixtureLexin().lookup("adoption", "full");
    const [absolut] = await fixtureLexin().lookup("absolut", "full");

    expect(abdikerar?.senses[0]?.notes).toContain("Construction: ngn abdikerar");
    expect(adoption?.senses[0]?.notes).toContainEqual(
      expect.stringMatching(/^Explanation: barnet \(adoptivbarnet\) får samma rättsliga/),
    );
    expect(absolut?.senses[0]?.notes).toContain("Opposite: relativ");
  });

  test("drops the italic markup Lexin uses for mentioned words", async () => {
    const [entry] = await fixtureLexin().lookup("god", "full");

    expect(entry?.senses[0]?.notes).toContain("komparation bättre, bäst");
    expect(allText([entry].filter((value) => value !== undefined))).not.toContain("<i>");
  });

  test("lists every pronunciation Lexin gives", async () => {
    const [entry] = await fixtureLexin().lookup("abbot", "full");

    expect(entry?.senses[0]?.notes[0]?.normalize("NFC")).toBe(
      "Pronunciation: [ạb:åt:] or [²ạb:åt:]".normalize("NFC"),
    );
  });

  test("credits Isof with a link to the word on Lexin and the file date", async () => {
    const [entry] = await fixtureLexin().lookup("går", "full");

    expect(entry?.source).toMatchObject({
      name: "Lexin",
      publisher: "Institutet för språk och folkminnen (Isof)",
      dataset: "Lexin: Svenska ord, 4th version, file of 2026-10-01",
      license: "CC BY 4.0",
      url: "https://lexin.nada.kth.se/lexin/#searchinfo=both,swe_swe,g%C3%A5r;",
      retrievedAt: "2026-10-01",
    });
    expect(entry?.source.notice).toContain("https://creativecommons.org/licenses/by/4.0/");
  });

  test("gives learners the same answer, because Lexin is a learner dictionary", async () => {
    const dictionary = fixtureLexin();

    expect(await dictionary.lookup("hus", "learner")).toEqual(
      await dictionary.lookup("hus", "full"),
    );
  });

  test("returns no entries for a word Lexin does not have", async () => {
    expect(await fixtureLexin().lookup("xyzzy", "full")).toEqual([]);
  });

  test("reports Lexin as unavailable when the database fails", async () => {
    const dictionary = createLexin({
      query: async () => {
        throw new Error("D1_ERROR");
      },
    });

    await expect(dictionary.lookup("hus", "full")).rejects.toBeInstanceOf(DictionaryUnavailable);
  });

  test("reports Lexin as unavailable before the first load", async () => {
    const dictionary = createLexin({ query: async () => [] });

    await expect(dictionary.lookup("hus", "full")).rejects.toBeInstanceOf(DictionaryUnavailable);
  });
});
