import { DictionaryUnavailable, Entry } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createWiktionary, type EditionCode, senseIndexCovers, spellings } from "../src/index.ts";
import { fixtureWiktionary } from "./fixtures.ts";

const noRows = async () => [];

async function lookup(code: EditionCode, query: string) {
  return (await fixtureWiktionary(code)).lookup(query, "full");
}

function headwords(entries: Entry[]) {
  return entries.map((entry) => [entry.headword, entry.homonym]);
}

describe("Wikcionario (Spanish)", () => {
  test("returns the senses of casa in the order the page numbers them", async () => {
    const [entry] = await lookup("es", "casa");

    expect(Entry.parse(entry)).toEqual(entry);
    expect(entry).toMatchObject({ id: "wikcionario:casa:1", headword: "casa", language: "es" });
    expect(entry?.matchedForm).toBeUndefined();
    expect(entry?.senses.slice(0, 2)).toMatchObject([
      {
        number: "1",
        definitions: ["Edificación destinada a vivienda."],
        partOfSpeech: ["noun", "feminine"],
      },
      {
        number: "2",
        definitions: ["Domicilio."],
        synonyms: ["domicilio", "hogar", "lar", "morada", "residencia", "vivienda"],
      },
    ]);
  });

  test("names comí as the preterite of comer, not the present perfect", async () => {
    const entries = await lookup("es", "comí");

    expect(headwords(entries)).toEqual([
      ["comer", 1],
      ["comer", 2],
    ]);
    expect(entries[0]?.matchedForm).toEqual({
      form: "comí",
      label: "first-person singular preterite indicative",
    });
  });

  test("returns the headword first, then the verb whose form it is", async () => {
    const entries = await lookup("es", "casa");

    expect(headwords(entries)).toEqual([
      ["casa", 1],
      ["casar", 1],
      ["casar", 3],
    ]);
    expect(entries[1]?.matchedForm?.label).toBe(
      "third-person singular present indicative or second-person singular present imperative",
    );
  });

  test("returns each section of banco as its own homonym", async () => {
    const entries = await lookup("es", "banco");

    expect(headwords(entries)).toEqual([
      ["banco", 1],
      ["banco", 2],
    ]);
    expect(entries[1]?.senses[0]).toMatchObject({
      partOfSpeech: ["interjection"],
      register: ["Argentina", "colloquial"],
    });
  });

  test("gives each sense the translations its number is listed for", async () => {
    const [entry] = await lookup("es", "banco");

    expect(entry?.senses[0]?.translations).toContainEqual({ language: "en", text: "bank" });
    expect(entry?.senses[1]?.translations).toContainEqual({ language: "en", text: "bench" });
    expect(entry?.senses[1]?.translations).not.toContainEqual({ language: "en", text: "bank" });
  });

  test("matches a capitalised form in lower case", async () => {
    const entries = await lookup("es", "Comí");

    expect(entries[0]?.headword).toBe("comer");
  });

  test("leaves out entries for other languages on the same page", async () => {
    const entries = await lookup("es", "casa");

    expect(entries.every((entry) => entry.language === "es")).toBe(true);
    expect(entries.filter((entry) => entry.headword === "casa")).toHaveLength(1);
  });

  test("credits Wikcionario with a link to the word's page and the dump date", async () => {
    const [entry] = await lookup("es", "comí");

    expect(entry?.source).toMatchObject({
      name: "Kaikki.org",
      system: "wiktextract",
      dataset: "Wikcionario dump of 2026-11-01",
      publisher: "Wikcionario contributors",
      license: "CC BY-SA 4.0",
      url: "https://es.wiktionary.org/wiki/comer",
      retrievedAt: "2026-11-01",
    });
    expect(entry?.source.notice).toContain("https://creativecommons.org/licenses/by-sa/4.0/");
  });

  test("returns no entries for a word Wikcionario does not have", async () => {
    expect(await lookup("es", "xyzzy")).toEqual([]);
  });
});

describe("German Wiktionary", () => {
  test("returns Haus, then Hau, whose genitive singular is Haus", async () => {
    const entries = await lookup("de", "Haus");

    expect(headwords(entries)).toEqual([
      ["Haus", 1],
      ["Hau", 1],
    ]);
    expect(entries[0]?.senses[0]).toMatchObject({
      number: "1",
      definitions: ["zu einem bestimmten Zweck erbautes Gebäude"],
      partOfSpeech: ["noun", "neuter"],
    });
    expect(entries[1]?.matchedForm).toEqual({ form: "Haus", label: "genitive singular" });
  });

  test("shows a numbered sub-sense without its parent's definition", async () => {
    const [seite] = await lookup("de", "Seite");
    const [side, outside] = seite?.senses ?? [];

    expect([side?.number, outside?.number]).toEqual(["1", "1a"]);
    expect(outside?.definitions).toHaveLength(1);
    expect(outside?.definitions[0]).not.toBe(side?.definitions[0]);
    expect(outside?.definitions[0]).toMatch(/^eines Gegenstandes nach außen/);
  });

  test("names the case and number of an inflected noun", async () => {
    const [entry] = await lookup("de", "Häuser");

    expect(entry?.headword).toBe("Haus");
    expect(entry?.matchedForm?.label).toBe(
      "nominative plural or genitive plural or accusative plural",
    );
  });

  test("finds gehen from ging, with person, tense and mood from the conjugation table", async () => {
    const [entry] = await lookup("de", "ging");

    expect(entry?.headword).toBe("gehen");
    expect(entry?.matchedForm?.label).toBe(
      "first-person singular past indicative active or third-person singular past indicative active",
    );
  });

  test("returns the three Kiefer sections as homonyms", async () => {
    const entries = await lookup("de", "Kiefer");

    expect(headwords(entries)).toEqual([
      ["Kiefer", 1],
      ["Kiefer", 2],
      ["Kiefer", 3],
    ]);
    expect(entries.map((entry) => entry.senses[0]?.domains)).toEqual([["botany"], ["anatomy"], []]);
  });

  test("gives a plural only to the homonym whose table lists it", async () => {
    const entries = await lookup("de", "Bänke");

    expect(headwords(entries)).toEqual([["Bank", 1]]);
    expect(entries[0]?.senses[0]?.definitions[0]).toMatch(/^Sitz- oder Ablagegelegenheit/);
  });

  test("finds a noun typed in lower case, and leaves out the English bank", async () => {
    const entries = await lookup("de", "bank");

    expect(headwords(entries)).toEqual([
      ["Bank", 1],
      ["Bank", 2],
    ]);
    expect(entries.every((entry) => entry.language === "de")).toBe(true);
  });

  test("credits the German Wiktionary with a link to the word's page", async () => {
    const [entry] = await lookup("de", "Häuser");

    expect(entry?.source).toMatchObject({
      dataset: "German Wiktionary dump of 2026-11-01",
      publisher: "German Wiktionary contributors",
      url: "https://de.wiktionary.org/wiki/Haus",
    });
  });

  test("returns no entries for a word the German Wiktionary does not have", async () => {
    expect(await lookup("de", "xyzzy")).toEqual([]);
  });
});

describe("Wiktionnaire (French)", () => {
  test("returns the three chat sections as homonyms, in page order", async () => {
    const entries = await lookup("fr", "chat");

    expect(entries.map((entry) => entry.id)).toEqual([
      "wiktionnaire:chat:1",
      "wiktionnaire:chat:2",
      "wiktionnaire:chat:3",
    ]);
    expect(entries[0]?.senses[0]?.definitions[0]).toMatch(/^Mammifère carnivore félin/);
    expect(entries[2]?.senses[0]?.definitions[0]).toMatch(/^Communication textuelle/);
  });

  test("numbers senses by position, since the edition gives no numbers", async () => {
    const [entry] = await lookup("fr", "chat");

    expect(entry?.senses.slice(0, 3).map((sense) => sense.number)).toEqual(["1", "2", "3"]);
    expect(entry?.senses[0]?.translations).toContainEqual({ language: "en", text: "cat" });
    expect(entry?.senses[1]?.translations).toContainEqual({ language: "en", text: "tomcat" });
    expect(entry?.senses[1]?.translations).not.toContainEqual({ language: "en", text: "cat" });
  });

  test("numbers a sub-sense after its parent and shows only its own definition", async () => {
    const entries = await lookup("fr", "chat");
    const ship = entries[1];

    expect(ship?.senses.map((sense) => sense.number)).toEqual(["1", "2", "3", "3a"]);
    expect(ship?.senses[2]?.definitions[0]).toMatch(/^Navire servant au chargement/);
    expect(ship?.senses[3]?.definitions).toHaveLength(1);
    expect(ship?.senses[3]?.definitions[0]).toMatch(/^Yacht à voiles/);
  });

  test("finds every chat from the plural, with no entry for the plural's own page", async () => {
    const entries = await lookup("fr", "chats");

    expect(headwords(entries)).toEqual([
      ["chat", 1],
      ["chat", 2],
      ["chat", 3],
    ]);
    expect(entries.every((entry) => entry.matchedForm?.label === "plural")).toBe(true);
  });

  test("reads person and number from the pronoun in the conjugation table", async () => {
    const [entry] = await lookup("fr", "mangeons");

    expect(entry?.headword).toBe("manger");
    expect(entry?.matchedForm?.label).toBe(
      "first-person plural present indicative or present imperative",
    );
  });

  test("names a past participle", async () => {
    const [entry] = await lookup("fr", "mangé");

    expect(entry?.matchedForm).toEqual({ form: "mangé", label: "past participle" });
  });

  test("matches a typewriter apostrophe to the typographic one the edition uses", async () => {
    const entries = await lookup("fr", "aujourd'hui");

    expect(entries[0]?.headword).toBe("aujourd’hui");
    expect(entries[0]?.source.url).toBe("https://fr.wiktionary.org/wiki/aujourd%E2%80%99hui");
  });

  test("leaves out the English chat on the same page", async () => {
    const entries = await lookup("fr", "chat");
    const definitions = entries.flatMap((entry) => entry.senses.flatMap((s) => s.definitions));

    expect(entries.every((entry) => entry.language === "fr")).toBe(true);
    expect(definitions.some((definition) => /Bavarder/.test(definition))).toBe(false);
  });

  test("credits Wiktionnaire with a link to the word's page", async () => {
    const [entry] = await lookup("fr", "chats");

    expect(entry?.source).toMatchObject({
      dataset: "Wiktionnaire dump of 2026-10-01",
      publisher: "Wiktionnaire contributors",
      url: "https://fr.wiktionary.org/wiki/chat",
    });
  });

  test("returns no entries for a word Wiktionnaire does not have", async () => {
    expect(await lookup("fr", "xyzzy")).toEqual([]);
  });
});

describe("any edition", () => {
  test("reports the dictionary as unavailable when the database fails", async () => {
    const dictionary = createWiktionary({
      edition: "fr",
      query: async () => {
        throw new Error("D1_ERROR");
      },
    });

    await expect(dictionary.lookup("chat", "full")).rejects.toBeInstanceOf(DictionaryUnavailable);
  });

  test("reports the dictionary as unavailable before the first load", async () => {
    const dictionary = createWiktionary({ edition: "de", query: noRows });

    await expect(dictionary.lookup("Haus", "full")).rejects.toBeInstanceOf(DictionaryUnavailable);
  });

  test("names the language and dictionary each endpoint serves", () => {
    expect(
      (["fr", "de", "es"] as const).map((edition) => {
        const { slug, name, languageName } = createWiktionary({ edition, query: noRows });
        return [slug, name, languageName];
      }),
    ).toEqual([
      ["wiktionnaire", "Wiktionnaire", "French"],
      ["wiktionary-de", "German Wiktionary", "German"],
      ["wikcionario", "Wikcionario", "Spanish"],
    ]);
  });

  test("tries the typed spelling first, then lower case, then a capital", () => {
    expect(spellings("Haus", "de")).toEqual(["Haus", "haus"]);
    expect(spellings("bank", "de")).toEqual(["bank", "Bank"]);
    expect(spellings("aujourd'hui", "fr")).toEqual([
      "aujourd'hui",
      "aujourd’hui",
      "Aujourd'hui",
      "Aujourd’hui",
    ]);
    expect(spellings("geht’s", "de")).toEqual(["geht’s", "geht's", "Geht’s", "Geht's"]);
  });
});

describe("sense index ranges", () => {
  test.each([
    ["1", "1", true],
    ["1", "2", false],
    ["1", "1a", true],
    ["1a", "1a", true],
    ["1a", "1b", false],
    ["1-3,5", "2", true],
    ["1-3,5", "4", false],
    ["1-3,5", "5", true],
    ["1, 2", "2", true],
    ["1/2", "2", true],
    ["1 oder 2", "2", true],
    ["1.1-4", "1.3", true],
    ["1.2-2.1", "2.2", false],
    [undefined, "1", false],
  ])("%s covers sense %s: %s", (range, sense, covered) => {
    expect(senseIndexCovers(range, sense)).toBe(covered);
  });
});
