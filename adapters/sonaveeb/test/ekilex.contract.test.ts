import { describe, expect, test } from "vitest";
import { CollocationLookup, createSonaveeb, FormsLookup, RelationLookup, WordLookup } from "../src";

const apiKey = process.env.EKILEX_API_KEY;

describe.skipIf(!apiKey)("live Ekilex API", () => {
  const endpoint = createSonaveeb({ apiKey: apiKey ?? "", fetch: globalThis.fetch });
  const call = async (name: string, input: Record<string, unknown>) => {
    const tool = endpoint.tools.find((candidate) => candidate.name === name);
    if (!tool) throw new Error(`no tool ${name}`);
    return (await tool.call(input)).structuredContent;
  };

  test("maja still parses and has its first sense", async () => {
    const { words } = WordLookup.parse(await call("lookup_word", { query: "maja" }));
    expect(words[0]?.senses[0]?.number).toBe("1");
    expect(words[0]?.senses[0]?.translations).toContainEqual(
      expect.objectContaining({ language: "en" }),
    );
  });

  test("läksin resolves to minema, which governs kuhu", async () => {
    const { words } = WordLookup.parse(await call("lookup_word", { query: "läksin" }));
    const minema = words.find((word) => word.headword === "minema");
    expect(minema?.senses[0]?.government).toContain("kuhu");
  });

  test("vist returns both homonyms", async () => {
    const { words } = WordLookup.parse(await call("lookup_word", { query: "vist" }));
    expect(words.map((word) => word.homonym)).toEqual([1, 2]);
  });

  test("maja still has its forms, collocations and related words", async () => {
    const forms = FormsLookup.parse(await call("get_word_forms", { query: "maja" }));
    const collocations = CollocationLookup.parse(await call("get_collocations", { query: "maja" }));
    const related = RelationLookup.parse(await call("get_related_words", { query: "maja" }));

    expect(forms.words[0]?.paradigms[0]?.forms.map((form) => form.value)).toContain("majja");
    expect(collocations.words[0]?.senses[0]?.groups.length).toBeGreaterThan(0);
    expect(related.words[0]?.groups.map((group) => group.type)).toContain("ls-järelosaga");
  });
});
