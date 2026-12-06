import { DictionaryUnavailable, Entry } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createOrdbokene, type DictionaryCode, USER_AGENT } from "../src";
import { recordedOrd } from "./fixtures";

const now = () => new Date("2026-12-06T10:00:00Z");

function ordbokene(dictionary: DictionaryCode, overrides: Record<string, Response> = {}) {
  const recorded = recordedOrd(dictionary, overrides);
  return { dictionary: createOrdbokene({ dictionary, fetch: recorded.fetch, now }), recorded };
}

async function lookup(dictionary: DictionaryCode, query: string) {
  return ordbokene(dictionary).dictionary.lookup(query, "full");
}

describe("Bokmålsordboka lookup", () => {
  test("returns every numbered sense of hus in the order ordbokene.no shows them", async () => {
    const [entry] = await lookup("bm", "hus");

    expect(Entry.parse(entry)).toEqual(entry);
    expect(entry).toMatchObject({ headword: "hus", homonym: 1, language: "nb" });
    expect(entry?.senses.map((sense) => sense.number)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
    ]);
    expect(entry?.senses[0]).toMatchObject({
      definitions: [
        "bygning (med tak og vegger) brukt til bo- eller tilholdssted for mennesker eller dyr, til å lagre noe i og lignende",
      ],
      partOfSpeech: ["noun", "neuter"],
    });
    expect(entry?.senses[0]?.examples.map((example) => example.text)).toEqual([
      "bygge hus",
      "ha både hus og hytte",
      "et toetasjes hus",
      "sette opp nye hus på gården",
    ]);
  });

  test("lists the compounds a sense names in its notes", async () => {
    const [entry] = await lookup("bm", "hus");

    expect(entry?.senses[0]?.notes).toEqual([
      "som etterledd i ord som hundehus, kulturhus, rekkehus, sykehus, uthus, våningshus",
    ]);
  });

  test("writes cross-references as ordbokene.no does, with homograph and sense number", async () => {
    const [entry] = await lookup("bm", "hus");

    expect(entry?.senses[1]?.definitions).toEqual(["bosted, hjem (I, 1)"]);
  });

  test("expands the dictionary's abbreviations", async () => {
    const [city] = await lookup("bm", "by");

    expect(city?.senses[0]?.definitions[0]).toMatch(/kultur eller lignende$/);
    expect(city?.senses[1]?.definitions).toEqual(["i bestemt form entall: bysentrum"]);
  });

  test("leaves out fixed expressions, etymology and inflection tables", async () => {
    const [entry] = await lookup("bm", "hus");
    const text = JSON.stringify(entry);

    expect(text).not.toContain("fullt hus");
    expect(text).not.toContain("på huset");
    expect(text).not.toContain("norrønt");
  });

  test("puts the headword before words the query is an inflected form of", async () => {
    const entries = await lookup("bm", "hus");

    expect(entries.map((entry) => entry.headword)).toEqual(["hus", "huse"]);
    expect(entries[0]?.matchedForm).toBeUndefined();
    expect(entries[1]?.matchedForm).toEqual({ form: "hus", label: "imperative" });
  });

  test("names the inflected form the user typed", async () => {
    const entries = await lookup("bm", "huset");

    expect(entries.map((entry) => [entry.headword, entry.matchedForm])).toEqual([
      ["huse", { form: "huset", label: "past tense" }],
      ["hus", { form: "huset", label: "definite singular" }],
    ]);
    expect(
      (await lookup("bm", "gikk")).map((entry) => [entry.headword, entry.matchedForm]),
    ).toEqual([["gå", { form: "gikk", label: "past tense" }]]);
  });

  test("orders homographs by their number and lists every spelling of an article", async () => {
    const entries = await lookup("bm", "by");

    expect(entries.map((entry) => [entry.headword, entry.homonym])).toEqual([
      ["by", 1],
      ["by", 2],
      ["by", 3],
    ]);
    expect(entries[0]?.senses[0]?.partOfSpeech).toEqual(["noun", "masculine"]);
    expect(entries[2]?.writings.map((writing) => writing.text)).toEqual(["by", "byde"]);
  });

  test("hides a sense number of 0 in a cross-reference, as ordbokene.no does", async () => {
    const [entry] = await lookup("bm", "absurd");

    expect(entry?.senses[0]?.definitions[0]).toBe("meningsløs, urimelig (1)");
    expect(JSON.stringify(entry)).not.toContain("(0)");
  });

  test("lists compounds by their lemma alone", async () => {
    const entries = await lookup("bm", "kløver");
    const plant = entries.find((entry) => entry.headword === "kløver");

    expect(plant?.senses[0]?.notes).toEqual([
      "som etterledd i ord som firkløver, hvitkløver, rødkløver",
    ]);
  });

  test("keeps a general cross-reference above numbered senses as a note on the first", async () => {
    const [entry] = await lookup("bm", "rulle opp");

    expect(entry?.senses.map((sense) => sense.number)).toEqual(["1", "2", "3", "4", "5"]);
    expect(entry?.senses[0]?.notes).toEqual(["Se: rulle"]);
    expect(entry?.senses[0]?.definitions).toEqual(["folde sammen (oppover) til en rull"]);
  });

  test("numbers a bulleted sub-sense under its parent", async () => {
    const [entry] = await lookup("bm", "periodevis");

    expect(entry?.senses.map((sense) => [sense.number, sense.definitions])).toEqual([
      ["1", ["som skjer i perioder", "tidvis"]],
      ["1.1", ["brukt som adverb:"]],
    ]);
    expect(entry?.senses[1]?.examples).toEqual([
      { text: "periodevis er han dårlig", translations: [] },
    ]);
  });

  test("writes superscripts, subscripts and fractions as text", async () => {
    const [jolle] = await lookup("bm", "finnjolle");
    const [halvfemte] = await lookup("bm", "halvfemte");
    const [tiamin] = await lookup("bm", "tiamin");

    expect(jolle?.senses[0]?.definitions).toEqual(["enmanns seilbåt med 10 m² seilareal"]);
    expect(halvfemte?.senses[0]?.definitions).toEqual(["fire og en halv, 4 1⁄2"]);
    expect(tiamin?.senses[0]?.definitions[0]).toContain("vitamin B₁");
  });

  test("credits Bokmålsordboka, its owners and ordbøkene.no with a link to the article", async () => {
    const [entry] = await lookup("bm", "hus");

    expect(entry?.source).toEqual({
      name: "ordbøkene.no",
      publisher: "Universitetet i Bergen og Språkrådet",
      dataset: "Bokmålsordboka",
      license: "CC BY 4.0",
      url: "https://ordbokene.no/nob/bm/24627",
      retrievedAt: "2026-12-06",
    });
  });

  test("returns the same senses at the learner level, since ordbokene.no has no learner edition", async () => {
    const { dictionary } = ordbokene("bm");

    expect(await dictionary.lookup("hus", "learner")).toEqual(
      await dictionary.lookup("hus", "full"),
    );
  });

  test("returns nothing for a word it does not have, without fetching articles", async () => {
    const { dictionary, recorded } = ordbokene("bm");

    expect(await dictionary.lookup("xyzzyq", "full")).toEqual([]);
    expect(recorded.requests.map((request) => request.url)).toEqual([
      "https://ord.uib.no/api/articles?w=xyzzyq&dict=bm&scope=ei",
    ]);
  });

  test("identifies itself to ord.uib.no", async () => {
    const { dictionary, recorded } = ordbokene("bm");
    await dictionary.lookup("hus", "full");

    expect(new Set(recorded.requests.map((request) => request.userAgent))).toEqual(
      new Set([USER_AGENT]),
    );
  });

  test("throws DictionaryUnavailable when the search answers with an error", async () => {
    const { dictionary } = ordbokene("bm", {
      "/api/articles?w=hus": new Response("down", { status: 503 }),
    });

    await expect(dictionary.lookup("hus", "full")).rejects.toThrow(
      new DictionaryUnavailable("Bokmålsordboka", 503),
    );
  });

  test("throws DictionaryUnavailable when an article answers with an error", async () => {
    const { dictionary } = ordbokene("bm", {
      "/bm/article/24650.json": new Response("down", { status: 500 }),
    });

    await expect(dictionary.lookup("hus", "full")).rejects.toThrow(
      new DictionaryUnavailable("Bokmålsordboka", 500),
    );
  });
});

describe("Nynorskordboka lookup", () => {
  test("names the inflected form and credits Nynorskordboka", async () => {
    const entries = await lookup("nn", "husa");
    const hus = entries.find((entry) => entry.headword === "hus");

    expect(hus).toMatchObject({
      language: "nn",
      matchedForm: { form: "husa", label: "definite plural" },
    });
    expect(hus?.senses[0]?.definitions).toEqual([
      "bygning (med tak og vegger) brukt til bu- eller tilhaldsstad for menneske og dyr, til lagringsstad og liknande",
    ]);
    expect(hus?.source).toMatchObject({
      dataset: "Nynorskordboka",
      url: "https://ordbokene.no/nno/nn/31964",
    });
  });

  test("returns every homograph of fly in order, past the first eight the search lists", async () => {
    const entries = await lookup("nn", "fly");

    expect(entries.map((entry) => entry.homonym)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 10, 11]);
  });

  test("orders homographs by the number of the spelling that matched, then inflected forms", async () => {
    const entries = await lookup("nn", "for");

    expect(entries.map((entry) => [entry.headword, entry.matchedForm?.label])).toEqual([
      ["for", undefined],
      ["fôr", undefined],
      ["fôr", undefined],
      ["for", undefined],
      ["for", undefined],
      ["for", undefined],
      ["f.o.r.", undefined],
      ["fare", "past tense"],
      ["fore", "imperative"],
      ["fôre", "imperative"],
      ["fôre", "imperative"],
    ]);
  });

  test("writes homograph numbers past ten as Roman numerals", async () => {
    const [entry] = await lookup("nn", "flykte");

    expect(entry?.senses[0]?.definitions[0]).toBe("fly (XI), rømme (særleg frå fare)");
  });

  test("puts the headword gjekk before the verbs it inflects", async () => {
    const entries = await lookup("nn", "gjekk");

    expect(entries.map((entry) => [entry.headword, entry.matchedForm?.label])).toEqual([
      ["gjekk", undefined],
      ["gjekke", "imperative"],
      ["gå", "past tense"],
    ]);
  });

  test("returns nothing for a word it does not have", async () => {
    expect(await lookup("nn", "xyzzyq")).toEqual([]);
  });
});
