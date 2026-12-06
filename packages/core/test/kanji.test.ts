import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { describe, expect, test } from "vitest";
import { createDictionaryServer, type Dictionary, type Kanji } from "../src";

const source = {
  name: "KANJIDIC2",
  publisher: "Electronic Dictionary Research and Development Group",
  dataset: "KANJIDIC2 2026-12-06",
  license: "CC BY-SA 4.0" as const,
  url: "https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MKU65e5",
  retrievedAt: "2026-12-06",
  notice: "KANJIDIC2 is the property of the EDRDG.",
};

const hi: Kanji = {
  character: "日",
  onReadings: ["ニチ", "ジツ"],
  kunReadings: ["ひ", "-び", "-か"],
  nameReadings: ["あき"],
  meanings: ["day", "sun", "Japan", "counter for days"],
  strokeCount: 4,
  grade: 1,
  oldJlptLevel: 4,
  frequencyRank: 1,
  source,
};

const rare: Kanji = {
  character: "鬱",
  onReadings: ["ウツ"],
  kunReadings: ["うっ.する", "ふさ.ぐ", "しげ.る"],
  nameReadings: [],
  meanings: ["gloom", "depression", "melancholy"],
  strokeCount: 29,
  grade: 8,
  source: { ...source, url: "https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MKU9b31" },
};

const HI_TEXT = [
  "## 日",
  "Meanings: day; sun; Japan; counter for days",
  "On: ニチ, ジツ",
  "Kun: ひ, -び, -か",
  "Names: あき",
  "Strokes: 4",
  "Grade: kyōiku kanji, taught in elementary school grade 1",
  "JLPT: level 4 of the four-level test used before 2010",
  "Frequency: 1 of the 2,500 kanji most used in newspapers",
].join("\n");

function dictionaryWithKanji(known: Kanji[]): Dictionary & { asked: string[][] } {
  const asked: string[][] = [];
  return {
    slug: "test",
    name: "Test Dictionary",
    languageName: "Japanese",
    matchesInflectedForms: false,
    asked,
    async lookup() {
      return [];
    },
    kanji: {
      name: "KANJIDIC2",
      async lookup(characters) {
        asked.push([...characters]);
        return known.filter((kanji) => characters.includes(kanji.character));
      },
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

async function lookupKanji(dictionary: Dictionary, characters: string) {
  const client = await connect(dictionary);
  const result = await client.callTool({ name: "lookup_kanji", arguments: { characters } });
  const [content] = result.content as [{ type: string; text: string }];
  return { structured: result.structuredContent, text: content.text };
}

describe("lookup_kanji", () => {
  test("is offered only by a dictionary that describes kanji", async () => {
    const withKanji = await (await connect(dictionaryWithKanji([]))).listTools();
    expect(withKanji.tools.map((tool) => [tool.name, tool.annotations?.readOnlyHint])).toEqual([
      ["lookup_word", true],
      ["lookup_kanji", true],
    ]);

    const { kanji: _kanji, ...withoutKanji } = dictionaryWithKanji([]);
    const plain = await (await connect(withoutKanji)).listTools();
    expect(plain.tools.map((tool) => tool.name)).toEqual(["lookup_word"]);
  });

  test("describes a kanji in text and as structured content, ending with the credit", async () => {
    const { structured, text } = await lookupKanji(dictionaryWithKanji([hi]), "日");

    expect(structured).toEqual({ query: "日", kanji: [hi], missing: [] });
    expect(text).toBe(
      `${HI_TEXT}\n\nSource: KANJIDIC2 2026-12-06, Electronic Dictionary Research and Development Group, via KANJIDIC2. CC BY-SA 4.0. https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MKU65e5 (retrieved 2026-12-06) KANJIDIC2 is the property of the EDRDG.`,
    );
  });

  test("leaves out what the source does not give for a kanji", async () => {
    const { text } = await lookupKanji(dictionaryWithKanji([rare]), "鬱");

    expect(text).toContain(
      "## 鬱\nMeanings: gloom; depression; melancholy\nOn: ウツ\nKun: うっ.する, ふさ.ぐ, しげ.る\nStrokes: 29\nGrade: jōyō kanji, taught in secondary school\n\nSource:",
    );
    expect(text).not.toContain("JLPT");
    expect(text).not.toContain("Frequency");
    expect(text).not.toContain("Names");
  });

  test("asks for each character once, in order, without spaces", async () => {
    const dictionary = dictionaryWithKanji([hi, rare]);
    const { structured } = await lookupKanji(dictionary, " 鬱 日鬱 ");

    expect(dictionary.asked).toEqual([["鬱", "日"]]);
    expect(structured).toMatchObject({ query: "鬱 日鬱", missing: [] });
  });

  test("describes each kanji of a word and names the characters it has no entry for", async () => {
    const { structured, text } = await lookupKanji(dictionaryWithKanji([hi]), "日よう");

    expect(structured).toMatchObject({ kanji: [hi], missing: ["よ", "う"] });
    expect(text).toMatch(/^## 日\n[\s\S]*\nSource: .*\n\nNot kanji in KANJIDIC2: よ, う$/);
  });

  test("credits each kanji under its own block, linked to that kanji", async () => {
    const { text } = await lookupKanji(dictionaryWithKanji([hi, rare]), "日鬱");
    const [first, second] = text.split("\n\n## ");

    expect(first).toContain("wwwjdic?1MKU65e5");
    expect(second).toMatch(/^鬱\n/);
    expect(second).toContain("wwwjdic?1MKU9b31");
  });

  test("says plainly when the query has no kanji", async () => {
    const { structured, text } = await lookupKanji(dictionaryWithKanji([hi]), "ねこ");

    expect(structured).toEqual({ query: "ねこ", kanji: [], missing: ["ね", "こ"] });
    expect(text).toBe(
      'KANJIDIC2 has no kanji in "ねこ". It describes single kanji; look up words and kana with lookup_word.',
    );
  });
});
