import { DictionaryUnavailable, Entry } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createWikislownik, senseIndexCovers } from "../src/index.ts";
import { fixtureWikislownik } from "./fixtures.ts";

describe("Wikisłownik lookup", () => {
  test("returns every sense Wikisłownik shows for kot, in order", async () => {
    const dictionary = await fixtureWikislownik();
    const [entry] = await dictionary.lookup("kot", "full");

    expect(Entry.parse(entry)).toEqual(entry);
    expect(entry).toMatchObject({ headword: "kot", homonym: 1, language: "pl" });
    expect(entry?.matchedForm).toBeUndefined();
    expect(entry?.senses.map((sense) => sense.number)).toEqual(["1.1", "1.2", "1.3", "1.4", "1.5"]);
    expect(entry?.senses[0]).toMatchObject({
      definitions: ["Felis catus Linnaeus, zwierzę domowe"],
      partOfSpeech: ["noun", "animate", "masculine"],
      domains: ["zoology"],
    });
    expect(entry?.senses[0]?.examples).toEqual([{ text: "Kot goni za myszą.", translations: [] }]);
    expect(entry?.senses[3]?.register).toEqual(["colloquial"]);
  });

  test("returns both homonyms of kot, then kota, whose genitive plural is kot", async () => {
    const dictionary = await fixtureWikislownik();
    const entries = await dictionary.lookup("kot", "full");

    expect(entries.map((entry) => [entry.headword, entry.homonym])).toEqual([
      ["kot", 1],
      ["kot", 2],
      ["kota", 1],
    ]);
    expect(entries[1]?.senses[0]?.definitions).toEqual(["rekrut, nowy uczeń"]);
    expect(entries.map((entry) => entry.id)).toEqual([
      "wikislownik:kot:1",
      "wikislownik:kot:2",
      "wikislownik:kota:1",
    ]);
    expect(entries[2]?.matchedForm).toEqual({ form: "kot", label: "genitive plural" });
  });

  test("finds pies from the inflected form psa and names the form", async () => {
    const dictionary = await fixtureWikislownik();
    const entries = await dictionary.lookup("psa", "full");

    expect(entries.map((entry) => [entry.headword, entry.homonym])).toEqual([
      ["pies", 1],
      ["pies", 2],
    ]);
    expect(entries[0]?.matchedForm).toEqual({
      form: "psa",
      label: "genitive singular or accusative singular",
    });
  });

  test("matches a capitalised word in lower case when no entry has the capital", async () => {
    const dictionary = await fixtureWikislownik();
    const entries = await dictionary.lookup("Psa", "full");

    expect(entries[0]?.headword).toBe("pies");
    expect(entries[0]?.matchedForm?.form).toBe("psa");
  });

  test("finds a verb from a form that the table lists with an alternative ending", async () => {
    const dictionary = await fixtureWikislownik();
    const [entry] = await dictionary.lookup("jestem", "full");

    expect(entry?.headword).toBe("być");
    expect(entry?.matchedForm).toEqual({
      form: "jestem",
      label: "first-person singular present",
    });
  });

  test("names the person, number and tense of a verb form", async () => {
    const dictionary = await fixtureWikislownik();
    const [entry] = await dictionary.lookup("czytam", "full");

    expect(entry?.headword).toBe("czytać");
    expect(entry?.matchedForm?.label).toBe("first-person singular present");
    expect(entry?.senses[0]?.partOfSpeech).toEqual(["verb", "imperfective", "transitive"]);
  });

  test("leaves out see-also notes and shows each entry note once", async () => {
    const dictionary = await fixtureWikislownik();
    const [entry] = await dictionary.lookup("pies", "full");
    const notes = entry?.senses.flatMap((sense) => sense.notes) ?? [];

    expect(entry?.senses[0]?.notes).toEqual(["gw. M. i W. lp „psi”"]);
    expect(entry?.senses[1]?.notes).toEqual(["samica psa: suka"]);
    expect(notes.filter((note) => note.startsWith("zob"))).toEqual([]);
  });

  test("cites the source of a quoted example and drops the extractor's table marker", async () => {
    const dictionary = await fixtureWikislownik();
    const [trotuar] = await dictionary.lookup("trotuar", "full");
    const [pies] = await dictionary.lookup("pies", "full");
    const quoted = trotuar?.senses
      .flatMap((sense) => sense.examples)
      .find((example) => example.text.includes("Tyrmand"));

    expect(quoted?.text).toMatch(/\(Leopold Tyrmand „Zły”, cz\. 1/);
    expect(pies?.senses[0]?.examples[1]?.text).toMatch(/psy$/);
  });

  test("gives each sense the synonyms and translations its number is listed for", async () => {
    const dictionary = await fixtureWikislownik();
    const [entry] = await dictionary.lookup("kot", "full");

    expect(entry?.senses[0]?.synonyms).toContain("dachowiec");
    expect(entry?.senses[0]?.translations).toContainEqual({ language: "en", text: "cat" });
    expect(entry?.senses[3]?.synonyms).toEqual(["farfocel"]);
    expect(entry?.senses[3]?.translations).toContainEqual({ language: "en", text: "dust bunny" });
    expect(entry?.senses[3]?.translations).not.toContainEqual({ language: "en", text: "cat" });
  });

  test("keeps translations into the served languages only", async () => {
    const dictionary = await fixtureWikislownik();
    const [entry] = await dictionary.lookup("kot", "full");
    const languages = new Set(
      entry?.senses.flatMap((sense) => sense.translations).map((t) => t.language),
    );

    expect([...languages].toSorted()).toEqual(["cs", "de", "en", "es", "fr", "it", "ru", "uk"]);
  });

  test("strips the leading comma that the extractor leaves on form-of definitions", async () => {
    const dictionary = await fixtureWikislownik();
    const entries = await dictionary.lookup("kota", "full");
    const formOf = entries.find((entry) => entry.homonym === 2);

    expect(formOf?.senses[0]?.definitions).toEqual(["lp od: kot"]);
    expect(formOf?.senses[0]?.register).toEqual(["accusative", "genitive"]);
  });

  test("credits Wikisłownik with a link to the word's page and the dump date", async () => {
    const dictionary = await fixtureWikislownik();
    const [entry] = await dictionary.lookup("być", "full");

    expect(entry?.source).toMatchObject({
      dataset: "Wikisłownik dump of 2026-10-01",
      publisher: "Wikisłownik contributors",
      license: "CC BY-SA 4.0",
      url: "https://pl.wiktionary.org/wiki/by%C4%87",
      retrievedAt: "2026-10-01",
    });
    expect(entry?.source.notice).toContain("https://creativecommons.org/licenses/by-sa/4.0/");
  });

  test("leaves out entries for other languages on the same page", async () => {
    const dictionary = await fixtureWikislownik();
    const entries = await dictionary.lookup("kot", "full");

    expect(entries.every((entry) => entry.language === "pl")).toBe(true);
    expect(
      entries.flatMap((entry) => entry.senses.flatMap((sense) => sense.definitions)),
    ).not.toContain("jak");
  });

  test("returns no entries for a word Wikisłownik does not have", async () => {
    const dictionary = await fixtureWikislownik();

    expect(await dictionary.lookup("xyzzy", "full")).toEqual([]);
  });

  test("reports the dictionary as unavailable when the database fails", async () => {
    const dictionary = createWikislownik({
      query: async () => {
        throw new Error("D1_ERROR");
      },
    });

    await expect(dictionary.lookup("kot", "full")).rejects.toBeInstanceOf(DictionaryUnavailable);
  });

  test("reports the dictionary as unavailable before the first load", async () => {
    const dictionary = createWikislownik({ query: async () => [] });

    await expect(dictionary.lookup("kot", "full")).rejects.toBeInstanceOf(DictionaryUnavailable);
  });
});

describe("sense index ranges", () => {
  test.each([
    ["1.1", "1.1", true],
    ["1.1", "1.2", false],
    ["1.1-4", "1.3", true],
    ["1.1-4", "1.5", false],
    ["1.2-2.1", "1.9", true],
    ["1.2-2.1", "2.2", false],
    ["1.1, 1.3", "1.3", true],
    ["1.1–3", "1.2", true],
    ["1", "1.7", true],
    ["1-2", "2.4", true],
    ["1-2", "3.1", false],
    [undefined, "1.1", false],
  ])("%s covers sense %s: %s", (range, sense, covered) => {
    expect(senseIndexCovers(range, sense)).toBe(covered);
  });
});
