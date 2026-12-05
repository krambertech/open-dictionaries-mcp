import { Entry } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createSonaveeb } from "../src";

const apiKey = process.env.EKILEX_API_KEY;

describe.skipIf(!apiKey)("live Ekilex API", () => {
  const dictionary = createSonaveeb({ apiKey: apiKey ?? "", fetch: globalThis.fetch });

  test("maja still parses and has its first sense", async () => {
    const [entry] = await dictionary.lookup("maja", "full");
    expect(Entry.parse(entry)).toEqual(entry);
    expect(entry?.senses[0]?.number).toBe("1");
    expect(entry?.senses[0]?.translations).toContainEqual({ language: "en", text: "house" });
  });

  test("läksin resolves to minema", async () => {
    const entries = await dictionary.lookup("läksin", "full");
    expect(entries.map((entry) => entry.headword)).toContain("minema");
  });

  test("vist returns both homonyms", async () => {
    const entries = await dictionary.lookup("vist", "full");
    expect(entries.map((entry) => entry.homonym)).toEqual([1, 2]);
  });
});
