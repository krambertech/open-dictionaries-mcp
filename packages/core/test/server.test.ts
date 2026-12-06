import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { describe, expect, test } from "vitest";
import {
  createDictionaryServer,
  type Dictionary,
  type Entry,
  entryEndpoint,
  type Level,
} from "../src";

const maja: Entry = {
  id: "test:1",
  headword: "maja",
  homonym: 1,
  language: "et",
  writings: [],
  readings: [],
  matchedForm: { form: "majas", label: "singular inessive (ainsuse seesütlev)" },
  senses: [
    {
      number: "1",
      definitions: ["hoone, kus inimesed elavad või töötavad"],
      partOfSpeech: ["noun"],
      register: [],
      domains: [],
      proficiency: "A1",
      notes: [],
      examples: [{ text: "Palkmaja.", translations: [] }],
      synonyms: [],
      translations: [
        { language: "en", text: "house" },
        { language: "en", text: "building" },
        { language: "ru", text: "дом" },
      ],
    },
  ],
  source: {
    name: "Sõnaveeb",
    publisher: "Eesti Keele Instituut",
    dataset: "EKI ühendsõnastik 2026",
    system: "Ekilex",
    license: "CC BY 4.0",
    url: "https://sonaveeb.ee/search/unif/dlall/dsall/maja",
    retrievedAt: "2026-12-06",
  },
};

const taberu: Entry = {
  id: "test:2",
  headword: "食べる",
  homonym: 1,
  language: "ja",
  matchedForm: { form: "食べた", label: "the past form" },
  writings: [
    { text: "食べる", labels: [], common: true, priority: ["ichi1", "news2", "nf25"] },
    { text: "喰べる", labels: ["irregular kanji usage"], common: false, priority: [] },
  ],
  readings: [
    {
      text: "たべる",
      labels: [],
      common: true,
      priority: ["ichi1", "news2", "nf25"],
      readsWritings: true,
    },
    {
      text: "くべる",
      labels: [],
      common: false,
      priority: [],
      readsWritings: true,
      appliesTo: ["喰べる"],
    },
    { text: "タベル", labels: [], common: false, priority: [], readsWritings: false },
  ],
  senses: [
    {
      number: "1",
      definitions: ["to eat"],
      partOfSpeech: ["Ichidan verb", "transitive verb"],
      register: [],
      domains: ["food, cooking"],
      notes: [],
      examples: [],
      synonyms: [],
      translations: [],
    },
    {
      number: "2",
      definitions: ["to live on (e.g. a salary)", "to live off"],
      partOfSpeech: ["Ichidan verb"],
      register: ["colloquial"],
      domains: [],
      restrictedTo: { writings: ["食べる"], readings: ["たべる"] },
      notes: ["usually of money"],
      examples: [],
      synonyms: [],
      translations: [],
    },
  ],
  source: {
    name: "JMdict",
    publisher: "Electronic Dictionary Research and Development Group",
    dataset: "JMdict_e 2026-12-05",
    license: "CC BY-SA 4.0",
    url: "https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MUJ%E9%A3%9F%E3%81%B9%E3%82%8B",
    retrievedAt: "2026-12-05",
    notice:
      "JMdict is the property of the EDRDG and is used in conformance with the Group's licence.",
  },
};

const MAJA_TEXT = [
  "## maja",
  '"majas" is singular inessive (ainsuse seesütlev) of maja.',
  "1. hoone, kus inimesed elavad või töötavad\n   Labels: noun, A1\n   Examples: Palkmaja.\n   Translations: en: house, building; ru: дом",
  "Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0. https://sonaveeb.ee/search/unif/dlall/dsall/maja (retrieved 2026-12-06)",
].join("\n\n");

function fakeDictionary(
  entries: Entry[],
  matchesInflectedForms = true,
): Dictionary & { calls: [string, Level][] } {
  const calls: [string, Level][] = [];
  return {
    slug: "test",
    name: "Test Dictionary",
    languageName: "Estonian",
    matchesInflectedForms,
    calls,
    async lookup(query, level) {
      calls.push([query, level]);
      return entries;
    },
  };
}

async function connect(dictionary: Dictionary): Promise<Client> {
  const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
  await createDictionaryServer(entryEndpoint(dictionary)).connect(serverSide);
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(clientSide);
  return client;
}

describe("lookup_word", () => {
  test("is listed as a read-only tool", async () => {
    const client = await connect(fakeDictionary([]));
    const { tools } = await client.listTools();
    expect(tools.map((tool) => [tool.name, tool.annotations?.readOnlyHint])).toEqual([
      ["lookup_word", true],
    ]);
  });

  test("answers with text a model can read and the entries as structured content", async () => {
    const dictionary = fakeDictionary([maja]);
    const client = await connect(dictionary);
    const result = await client.callTool({ name: "lookup_word", arguments: { query: " majas " } });

    expect(dictionary.calls).toEqual([["majas", "full"]]);
    expect(result.structuredContent).toEqual({ query: "majas", level: "full", entries: [maja] });
    const [content] = result.content as [{ type: string; text: string }];
    expect(content.text).toContain('"majas" is singular inessive (ainsuse seesütlev) of maja.');
    expect(content.text).toContain("1. hoone, kus inimesed elavad või töötavad");
    expect(content.text).toContain("Translations: en: house, building; ru: дом");
    expect(content.text).toContain(
      "Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0.",
    );
  });

  test("shows written forms, readings and the senses they are limited to", async () => {
    const client = await connect(fakeDictionary([taberu]));
    const result = await client.callTool({ name: "lookup_word", arguments: { query: "食べた" } });
    const [content] = result.content as [{ type: string; text: string }];

    expect(result.structuredContent).toEqual({ query: "食べた", level: "full", entries: [taberu] });
    expect(content.text).toContain('"食べた" is the past form of 食べる.');
    expect(content.text).toContain(
      "Written: 食べる (common), 喰べる (irregular kanji usage)\nReadings: たべる (common), くべる (only for 喰べる), タベル (not a reading of the written forms)",
    );
    expect(content.text).toContain(
      "1. to eat\n   Labels: Ichidan verb, transitive verb\n   Domains: food, cooking",
    );
    expect(content.text).toContain(
      "2. to live on (e.g. a salary) / to live off\n   Labels: Ichidan verb, colloquial\n   Only for: 食べる, たべる\n   Notes: usually of money",
    );
  });

  test("renders an entry without spellings exactly as before the spellings existed", async () => {
    const client = await connect(fakeDictionary([maja]));
    const result = await client.callTool({ name: "lookup_word", arguments: { query: "majas" } });
    const [content] = result.content as [{ type: string; text: string }];

    expect(content.text).toBe(MAJA_TEXT);
  });

  test("credits a source without a separate system and with its own notice", async () => {
    const client = await connect(fakeDictionary([taberu]));
    const result = await client.callTool({ name: "lookup_word", arguments: { query: "食べる" } });
    const [content] = result.content as [{ type: string; text: string }];

    expect(content.text).toContain(
      "Source: JMdict_e 2026-12-05, Electronic Dictionary Research and Development Group, via JMdict. CC BY-SA 4.0. https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MUJ%E9%A3%9F%E3%81%B9%E3%82%8B (retrieved 2026-12-05) JMdict is the property of the EDRDG and is used in conformance with the Group's licence.",
    );
  });

  test("passes the learner level through", async () => {
    const dictionary = fakeDictionary([maja]);
    const client = await connect(dictionary);
    await client.callTool({ name: "lookup_word", arguments: { query: "maja", level: "learner" } });
    expect(dictionary.calls).toEqual([["maja", "learner"]]);
  });

  test("says plainly when there is no entry", async () => {
    const client = await connect(fakeDictionary([]));
    const result = await client.callTool({ name: "lookup_word", arguments: { query: "qwerty" } });
    const [content] = result.content as [{ type: string; text: string }];
    expect(content.text).toBe('Test Dictionary has no Estonian entry for "qwerty".');
  });

  test("asks for the dictionary form when the dictionary does not match inflected forms", async () => {
    const client = await connect(fakeDictionary([], false));
    const { tools } = await client.listTools();
    expect(tools[0]?.description).toContain("Pass the dictionary form of the word");
    expect(tools[0]?.description).not.toContain("Accepts any form");

    const result = await client.callTool({ name: "lookup_word", arguments: { query: "食べた" } });
    const [content] = result.content as [{ type: string; text: string }];
    expect(content.text).toBe(
      'Test Dictionary has no Estonian entry for "食べた". If it is an inflected form, look up its dictionary form instead.',
    );
  });
});
