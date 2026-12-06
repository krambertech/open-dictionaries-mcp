import { DictionaryUnavailable } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import {
  COLLOCATION_DATASET,
  CollocationLookup,
  createSonaveeb,
  FormsLookup,
  MORPHOLOGY_DATASET,
  RelationLookup,
  WordLookup,
} from "../src";
import { fixture, majaRoutes, minemaRoutes, recordedEkilex } from "./fixtures";

const API_KEY = "test-key";
const now = () => new Date("2026-12-06T10:00:00Z");

function sonaveeb(routes: Record<string, unknown> = { ...majaRoutes, ...minemaRoutes }) {
  const recorded = recordedEkilex(routes);
  const endpoint = createSonaveeb({ apiKey: API_KEY, fetch: recorded.fetch, now });
  const call = async (name: string, input: Record<string, unknown>) => {
    const tool = endpoint.tools.find((candidate) => candidate.name === name);
    if (!tool) throw new Error(`no tool ${name}`);
    return tool.call(input);
  };
  return { endpoint, recorded, call };
}

async function lookup(query: string, level = "full", routes?: Record<string, unknown>) {
  const answer = await sonaveeb(routes).call("lookup_word", { query, level });
  return { ...WordLookup.parse(answer.structuredContent), text: answer.text };
}

async function forms(query: string, routes?: Record<string, unknown>) {
  const answer = await sonaveeb(routes).call("get_word_forms", { query });
  return { ...FormsLookup.parse(answer.structuredContent), text: answer.text };
}

async function collocations(query: string) {
  const answer = await sonaveeb().call("get_collocations", { query });
  return { ...CollocationLookup.parse(answer.structuredContent), text: answer.text };
}

async function related(query: string, level = "full") {
  const answer = await sonaveeb().call("get_related_words", { query, level });
  return { ...RelationLookup.parse(answer.structuredContent), text: answer.text };
}

describe("Sõnaveeb endpoint", () => {
  test("offers a lookup, word forms, collocations and related words", () => {
    expect(sonaveeb().endpoint.tools.map((tool) => tool.name)).toEqual([
      "lookup_word",
      "get_word_forms",
      "get_collocations",
      "get_related_words",
    ]);
  });

  test("answers every example its tools document from the recorded responses", async () => {
    const { endpoint } = sonaveeb();
    for (const tool of endpoint.tools) {
      expect(tool.examples.length).toBeGreaterThan(0);
      for (const example of tool.examples) {
        const answer = await tool.call(example.arguments);
        expect(answer.found, `${tool.name} ${JSON.stringify(example.arguments)}`).toBe(true);
      }
    }
  });
});

describe("lookup_word", () => {
  test("returns every sense Sõnaveeb shows for maja, in order", async () => {
    const { words } = await lookup("maja");
    const [maja] = words;

    expect(maja?.headword).toBe("maja");
    expect(maja?.senses.map((sense) => sense.number)).toEqual([
      "1",
      "1.1",
      "1.2",
      "1.3",
      "1.4",
      "2",
      "3",
    ]);
    expect(maja?.senses[0]).toMatchObject({
      definitions: ["hoone inimestele elamiseks, töötamiseks, nende teenindamiseks vms"],
      partsOfSpeech: [{ code: "s", name: "noun" }],
      proficiency: "A1",
      examples: ["Kodumaja.", "Palkmaja.", "Maja taga on kuur ja garaaž.", "Elame ühes majas."],
    });
    expect(maja?.senses[0]?.translations).toContainEqual({
      language: "en",
      words: [
        { word: "house", registers: [] },
        { word: "building", registers: [] },
      ],
    });
  });

  test("lists the similar-meaning words Sõnaveeb shows as synonyms, with their labels", async () => {
    const [maja] = (await lookup("maja")).words;

    expect(maja?.senses[1]?.synonyms.map((word) => word.word)).toEqual([
      "pere",
      "suits",
      "majapidamine",
    ]);
    expect(maja?.senses[0]?.synonyms).toContainEqual({
      word: "ehitus",
      registers: [{ code: "hrv", name: "harv" }],
    });
    expect(maja?.senses[0]?.translations.find((group) => group.language === "ru")).toEqual({
      language: "ru",
      words: [
        { word: "дом", registers: [] },
        { word: "домик", registers: [{ code: "hellitl", name: "hellitlev" }] },
      ],
    });
  });

  test("leaves out translations whose lexeme is not public", async () => {
    const [maja] = (await lookup("maja")).words;
    const english = (number: string) =>
      maja?.senses
        .find((sense) => sense.number === number)
        ?.translations.find((group) => group.language === "en")
        ?.words.map((word) => word.word);

    expect(english("1")).toEqual(["house", "building"]);
    expect(english("1.2")).toEqual(["house"]);
    expect(maja?.senses[1]?.translations).toEqual([
      { language: "ru", words: [{ word: "дом", registers: [] }] },
    ]);
  });

  test("returns the learner senses, examples and where-to forms at the learner level", async () => {
    const [maja] = (await lookup("maja", "learner")).words;

    expect(maja?.senses.map((sense) => sense.number)).toEqual(["1", "1.2"]);
    expect(maja?.senses[0]).toMatchObject({
      definitions: ["hoone, kus inimesed elavad või töötavad"],
      latives: ["majja"],
      examples: [
        "Mitu tuba teie majas on?",
        "Meie maja asub mere ääres.",
        "Firma kolis uude majja.",
      ],
      synonyms: [],
    });
    expect(maja?.senses[1]?.examples).toEqual(["Pidu toimus Õpetajate Majas."]);
  });

  test("shows the where-to form only to learners, as Sõnaveeb does", async () => {
    const [maja] = (await lookup("maja")).words;

    expect(maja?.senses[0]?.latives).toEqual([]);
  });

  test("shows the case or construction each sense of a verb governs", async () => {
    const { words, text } = await lookup("minema");
    const [minema] = words;

    expect(minema?.senses[0]?.government).toEqual(["kuhu", "millega", "mida tegema"]);
    expect(minema?.senses.find((sense) => sense.number === "1.2")?.grammar).toEqual([
      "koos samas vormis järgneva verbiga",
    ]);
    expect(text).toContain("   Government: kuhu, millega, mida tegema");
  });

  test("names the inflected form the user typed", async () => {
    const { words, text } = await lookup("majas");

    expect(words[0]?.matchedForm).toEqual({
      form: "majas",
      morphCode: "SgIn",
      label: "singular inessive (ainsuse seesütlev)",
    });
    expect(text).toContain('"majas" is singular inessive (ainsuse seesütlev) of maja.');
  });

  test("points to the collocations and related words the other tools list", async () => {
    const { words, text } = await lookup("maja");

    expect(words[0]?.senses[0]?.collocationCount).toBe(58);
    expect(words[0]?.relatedWordCount).toBeGreaterThan(200);
    expect(text).toContain("   Collocations: 58, listed by get_collocations");
    expect(text).toContain("listed by get_related_words");
  });

  test("credits the dataset, publisher and system with a link back to Sõnaveeb", async () => {
    const { words, text } = await lookup("maja");

    expect(words[0]?.source).toEqual({
      name: "Sõnaveeb",
      publisher: "Eesti Keele Instituut",
      dataset: "EKI ühendsõnastik 2026",
      system: "Ekilex",
      license: "CC BY 4.0",
      url: "https://sonaveeb.ee/search/unif/dlall/dsall/maja",
      retrievedAt: "2026-12-06",
    });
    expect(text.endsWith("(retrieved 2026-12-06)")).toBe(true);
  });

  test("sends the API key with every request", async () => {
    const { recorded, call } = sonaveeb(majaRoutes);
    await call("lookup_word", { query: "majas" });

    expect(recorded.requests.map((request) => request.apiKey)).toEqual([API_KEY, API_KEY]);
  });

  test("falls back to word search and keeps only Estonian words", async () => {
    const { recorded, call } = sonaveeb({
      "/api/form/search/tee": [],
      "/api/word/search/tee/eki": fixture("ws_tee.json"),
    });
    await expect(call("lookup_word", { query: "tee" })).rejects.toBeInstanceOf(
      DictionaryUnavailable,
    );

    expect(recorded.requests.map((request) => new URL(request.url).pathname)).toEqual([
      "/api/form/search/tee",
      "/api/word/search/tee/eki",
      "/api/word/details/242936/eki",
      "/api/word/details/242938/eki",
      "/api/word/details/2110404/eki",
    ]);
  });

  test("says plainly when neither search finds the word", async () => {
    const { words, text } = await lookup("qwerty", "full", {
      "/api/form/search/qwerty": [],
      "/api/word/search/qwerty/eki": { totalCount: 0, words: [] },
    });

    expect(words).toEqual([]);
    expect(text).toBe('Sõnaveeb has no Estonian entry for "qwerty".');
  });
});

describe("get_word_forms", () => {
  test("returns every case of maja with EKI's stress marks and parallel forms", async () => {
    const { words, text } = await forms("maja");
    const [paradigm] = words[0]?.paradigms ?? [];

    expect(paradigm?.inflectionType).toBe("17u");
    expect(paradigm?.forms).toHaveLength(37);
    expect(paradigm?.forms.find((form) => form.morphCode === "SgAdt")).toEqual({
      morphCode: "SgAdt",
      label: "singular short illative",
      labelEstonian: "ainsuse suunduv e lühike sisseütlev",
      value: "majja",
      pronunciation: "m`ajja",
      main: false,
      variant: false,
      groups: ["ainsus"],
    });
    expect(text).toContain("| partitive | maja | maju ~ majasid |");
    expect(text).toContain("| illative | majasse | majadesse ~ majusse |");
  });

  test("conjugates the verb behind an inflected form and drops the undetermined paradigm", async () => {
    const { words } = await forms("läksin");
    const [minema] = words;

    expect(minema?.headword).toBe("minema");
    expect(minema?.paradigms).toHaveLength(1);
    expect(minema?.paradigms[0]?.forms.find((form) => form.value === "läksin")).toMatchObject({
      morphCode: "IndIpfSg1",
      label: "indicative simple past, 1st person singular",
      labelEstonian: "kindla kõneviisi lihtmineviku ainsuse 1.p.",
    });
  });

  test("credits EKI's morphology database and serves no audio", async () => {
    const { words } = await forms("maja");

    expect(words[0]?.source.dataset).toBe(MORPHOLOGY_DATASET);
    expect(JSON.stringify(words)).not.toContain(".mp3");
  });

  test("leaves out a word that is not in the EKI combined dictionary", async () => {
    const { words, text } = await forms("xmaja", {
      "/api/form/search/xmaja": [{ wordId: 1, wordValue: "xmaja", homonymNr: 1, lang: "est" }],
      "/api/word/search/xmaja/eki": { totalCount: 0, words: [] },
    });

    expect(words).toEqual([]);
    expect(text).toBe('Sõnaveeb has no word forms for "xmaja".');
  });

  test("leaves out a word that Sõnaveeb does not publish", async () => {
    const unpublished = { wordId: 199880, wordValue: "maja", homonymNr: 1, lang: "est" };
    const { words } = await forms("maja", {
      ...majaRoutes,
      "/api/word/search/maja/eki": { words: [{ ...unpublished, wordPublic: false }] },
    });

    expect(words).toEqual([]);
  });
});

describe("get_collocations", () => {
  test("groups maja's collocations by sense and by the neighbouring word's part of speech", async () => {
    const { words, text } = await collocations("majas");
    const [maja] = words;

    expect(maja?.senses.map((sense) => sense.number)).toEqual(["1", "1.2"]);
    expect(maja?.senses[0]?.groups[0]).toMatchObject({
      partOfSpeech: { code: "A", name: "omadussõnaga" },
      relation: "Adj_modifier",
      examples: [
        "Minu vanemad erastasid aastaid tagasi ühe väikse maja küla keskuses.",
        "Liiga palju on linnas räämas maju.",
        "Liiga palju on linnas räämas maju, kuure ja aedu.",
      ],
    });
    expect(maja?.senses[0]?.groups[0]?.collocations.slice(0, 3)).toEqual([
      "uus maja",
      "vana maja",
      "suur maja",
    ]);
    expect(maja?.senses[1]?.groups).toEqual([
      {
        partOfSpeech: { code: "S", name: "nimisõnaga" },
        relation: "omastav_modifies",
        collocations: ["maja kodukord"],
        examples: [],
      },
    ]);
    expect(text).toContain("   with a verb (tegusõnaga): majas elama");
  });

  test("credits the collocation dictionary", async () => {
    const { words } = await collocations("maja");

    expect(words[0]?.source.dataset).toBe(COLLOCATION_DATASET);
  });

  test("has no learner level, because Ekilex does not mark which collocations learners see", () => {
    const tool = sonaveeb().endpoint.tools.find(
      (candidate) => candidate.name === "get_collocations",
    );

    expect(Object.keys(tool?.input.shape ?? {})).toEqual(["query"]);
  });
});

describe("get_related_words", () => {
  test("lists set expressions, compounds, similar words and equivalents in Sõnaveeb's order", async () => {
    const [maja] = (await related("maja")).words;

    expect(maja?.groups.map((group) => [group.type, group.language])).toEqual([
      ["ühend", undefined],
      ["ls-järelosaga", undefined],
      ["ls-esiosaga", undefined],
      ["raw", undefined],
      ["raw", "ru"],
    ]);
    expect(maja?.groups[0]?.words).toContain("maja pidama");
    expect(maja?.groups[3]?.words.slice(0, 5)).toEqual([
      "hoonestik",
      "sara",
      "hoonelobudik",
      "häärber",
      "vastasmaja",
    ]);
  });

  test("shows learners only the related words Sõnaveeb marks for them", async () => {
    const [maja] = (await related("maja", "learner")).words;

    expect(maja?.groups.map((group) => group.type)).toEqual(["ls-järelosaga", "raw", "raw"]);
    expect(maja?.groups[0]?.words).toEqual([
      "eramaja",
      "kaubamaja",
      "koolimaja",
      "kortermaja",
      "nukumaja",
      "paarismaja",
    ]);
  });

  test("names the words derived from a verb", async () => {
    const { words, text } = await related("minema");

    expect(words[0]?.groups[0]).toEqual({
      type: "deriv",
      name: "Derived words",
      words: ["minemine"],
    });
    expect(text).toContain("Derived words: minemine");
  });
});
