import { Entry } from "@open-dictionaries/core";
import { describe, expect, test } from "vitest";
import { createOrdbokene } from "../src";

describe("live ord.uib.no API", () => {
  const bokmal = createOrdbokene({ dictionary: "bm", fetch: globalThis.fetch });
  const nynorsk = createOrdbokene({ dictionary: "nn", fetch: globalThis.fetch });

  test("hus still parses and has its first sense", async () => {
    const [entry] = await bokmal.lookup("hus", "full");
    expect(Entry.parse(entry)).toEqual(entry);
    expect(entry?.headword).toBe("hus");
    expect(entry?.senses[0]?.number).toBe("1");
    expect(entry?.senses[0]?.partOfSpeech).toEqual(["noun", "neuter"]);
  });

  test("gikk resolves to gå", async () => {
    const entries = await bokmal.lookup("gikk", "full");
    expect(entries.map((entry) => [entry.headword, entry.matchedForm?.label])).toContainEqual([
      "gå",
      "past tense",
    ]);
  });

  test("husa resolves to hus in Nynorskordboka", async () => {
    const entries = await nynorsk.lookup("husa", "full");
    expect(entries.map((entry) => [entry.headword, entry.matchedForm?.label])).toContainEqual([
      "hus",
      "definite plural",
    ]);
  });

  test("by returns its three homographs in order", async () => {
    const entries = await bokmal.lookup("by", "full");
    expect(entries.map((entry) => entry.homonym)).toEqual([1, 2, 3]);
  });
});
