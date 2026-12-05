import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { describe, expect, test } from "vitest";
import { createDictionaryServer, type Dictionary, type Entry, type Level } from "../src";

const maja: Entry = {
  id: "test:1",
  headword: "maja",
  homonym: 1,
  language: "et",
  matchedForm: { form: "majas", label: "singular inessive (ainsuse seesütlev)" },
  senses: [
    {
      number: "1",
      definitions: ["hoone, kus inimesed elavad või töötavad"],
      partOfSpeech: ["noun"],
      register: [],
      proficiency: "A1",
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

function fakeDictionary(entries: Entry[]): Dictionary & { calls: [string, Level][] } {
  const calls: [string, Level][] = [];
  return {
    slug: "test",
    name: "Test Dictionary",
    languageName: "Estonian",
    calls,
    async lookup(query, level) {
      calls.push([query, level]);
      return entries;
    },
  };
}

async function connect(dictionary: Dictionary): Promise<Client> {
  const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
  await createDictionaryServer(dictionary).connect(serverSide);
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
});
