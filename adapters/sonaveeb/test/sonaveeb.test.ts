import { DictionaryUnavailable, Entry } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createSonaveeb } from "../src";
import { fixture, majaRoutes, recordedEkilex } from "./fixtures";

const API_KEY = "test-key";
const now = () => new Date("2026-12-06T10:00:00Z");

function sonaveeb(routes: Record<string, unknown>) {
  const recorded = recordedEkilex(routes);
  return { dictionary: createSonaveeb({ apiKey: API_KEY, fetch: recorded.fetch, now }), recorded };
}

describe("Sõnaveeb lookup", () => {
  test("returns every sense Sõnaveeb shows for maja, in order", async () => {
    const { dictionary } = sonaveeb(majaRoutes);
    const [entry] = await dictionary.lookup("maja", "full");

    expect(Entry.parse(entry)).toEqual(entry);
    expect(entry?.headword).toBe("maja");
    expect(entry?.senses.map((sense) => sense.number)).toEqual([
      "1",
      "1.1",
      "1.2",
      "1.3",
      "1.4",
      "2",
      "3",
    ]);
    expect(entry?.senses[0]).toMatchObject({
      definitions: ["hoone inimestele elamiseks, töötamiseks, nende teenindamiseks vms"],
      partOfSpeech: ["noun"],
      proficiency: "A1",
    });
    expect(entry?.senses[0]?.examples.map((example) => example.text)).toContain("Palkmaja.");
    expect(entry?.senses[0]?.translations).toContainEqual({ language: "en", text: "house" });
  });

  test("returns the learner senses and definitions at the learner level", async () => {
    const { dictionary } = sonaveeb(majaRoutes);
    const [entry] = await dictionary.lookup("maja", "learner");

    expect(entry?.senses.map((sense) => sense.number)).toEqual(["1", "1.2"]);
    expect(entry?.senses[0]?.definitions).toEqual(["hoone, kus inimesed elavad või töötavad"]);
    expect(entry?.senses[1]?.examples.map((example) => example.text)).toEqual([
      "Pidu toimus Õpetajate Majas.",
    ]);
  });

  test("leaves out translations and synonyms whose lexeme is not public", async () => {
    const { dictionary } = sonaveeb(majaRoutes);
    const [entry] = await dictionary.lookup("maja", "full");
    const family = entry?.senses.find((sense) => sense.number === "1.1");
    const institution = entry?.senses.find((sense) => sense.number === "1.2");

    expect(family?.synonyms).toEqual([]);
    expect(family?.translations).toEqual([{ language: "ru", text: "дом" }]);
    expect(institution?.translations).not.toContainEqual({ language: "en", text: "place" });
  });

  test("names the inflected form the user typed", async () => {
    const { dictionary } = sonaveeb(majaRoutes);
    const [entry] = await dictionary.lookup("majas", "full");

    expect(entry?.matchedForm).toEqual({
      form: "majas",
      label: "singular inessive (ainsuse seesütlev)",
    });
  });

  test("credits the dataset, publisher and system with a link back to Sõnaveeb", async () => {
    const { dictionary } = sonaveeb(majaRoutes);
    const [entry] = await dictionary.lookup("maja", "full");

    expect(entry?.source).toEqual({
      name: "Sõnaveeb",
      publisher: "Eesti Keele Instituut",
      dataset: "EKI ühendsõnastik 2026",
      system: "Ekilex",
      license: "CC BY 4.0",
      url: "https://sonaveeb.ee/search/unif/dlall/dsall/maja",
      retrievedAt: "2026-12-06",
    });
  });

  test("sends the API key with every request", async () => {
    const { dictionary, recorded } = sonaveeb(majaRoutes);
    await dictionary.lookup("majas", "full");

    expect(recorded.requests.map((request) => request.apiKey)).toEqual([API_KEY, API_KEY]);
  });

  test("falls back to word search and keeps only Estonian words", async () => {
    const { dictionary, recorded } = sonaveeb({
      "/api/form/search/tee": [],
      "/api/word/search/tee/eki": fixture("ws_tee.json"),
    });
    await expect(dictionary.lookup("tee", "full")).rejects.toBeInstanceOf(DictionaryUnavailable);

    expect(recorded.requests.map((request) => new URL(request.url).pathname)).toEqual([
      "/api/form/search/tee",
      "/api/word/search/tee/eki",
      "/api/word/details/242936/eki",
      "/api/word/details/242938/eki",
      "/api/word/details/2110404/eki",
    ]);
  });

  test("returns no entries when neither search finds the word", async () => {
    const { dictionary } = sonaveeb({
      "/api/form/search/qwerty": [],
      "/api/word/search/qwerty/eki": { totalCount: 0, words: [] },
    });

    expect(await dictionary.lookup("qwerty", "full")).toEqual([]);
  });
});
