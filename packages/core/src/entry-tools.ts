import { z } from "zod";
import type { Dictionary, KanjiDictionary } from "./dictionary";
import { Level, LookupResult } from "./entry";
import { KanjiResult } from "./kanji";
import { renderKanjiLookup, renderLookup } from "./render";
import { defineTool, type DictionaryEndpoint, type DictionaryTool } from "./tool";

export const MAX_KANJI_QUERY = 20;

export const WordQuery = z.string().trim().normalize("NFC").min(1).max(100);

const NOT_A_CHARACTER = /[\s\p{Cf}\u180B-\u180D\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u;

const CHARACTER_WITH_MARKS = /\P{M}\p{M}*|\p{M}+/gu;

function composed(sequence: string): string {
  return Array.from(sequence).length > 1 ? sequence.normalize("NFC") : sequence;
}

function distinctCharacters(text: string): string[] {
  const visible = Array.from(text)
    .filter((character) => !NOT_A_CHARACTER.test(character))
    .join("");
  return [...new Set((visible.match(CHARACTER_WITH_MARKS) ?? []).map(composed))];
}

function lookupWordTool(dictionary: Dictionary): DictionaryTool {
  return defineTool({
    name: "lookup_word",
    title: `Look up a ${dictionary.languageName} word in ${dictionary.name}`,
    description: dictionary.matchesInflectedForms
      ? `Use when the user asks what a ${dictionary.languageName} word means, gives an inflected form and wants its base word, or needs examples, synonyms or translations. Accepts any form of the word. Set level to "learner" for the simpler senses and examples written for language learners.`
      : `Use when the user asks what a ${dictionary.languageName} word means, how it is written or read, or needs its senses. Pass the dictionary form of the word: inflected forms are not matched.`,
    input: z.object({ query: WordQuery, level: Level.default("full") }),
    output: LookupResult,
    examples: [],
    found: (result) => result.entries.length > 0,
    run: async ({ query, level }) => ({
      query,
      level,
      entries: await dictionary.lookup(query, level),
    }),
    render: (result) => renderLookup(dictionary, result),
  });
}

function lookupKanjiTool(kanjiDictionary: KanjiDictionary): DictionaryTool {
  return defineTool({
    name: "lookup_kanji",
    title: `Look up kanji in ${kanjiDictionary.name}`,
    description:
      "Use when the user asks about a kanji character itself: its on and kun readings, meanings, stroke count, school grade, JLPT level or how common it is. Pass one or more kanji, such as 日 or 食堂; each is described separately. For what a word means, use lookup_word.",
    input: z.object({ characters: z.string().trim().min(1).max(MAX_KANJI_QUERY) }),
    output: KanjiResult,
    examples: [],
    found: (result) => result.kanji.length > 0,
    run: async ({ characters }) => {
      const wanted = distinctCharacters(characters);
      const answered = new Map(
        (wanted.length > 0 ? await kanjiDictionary.lookup(wanted) : []).map((item) => [
          item.character,
          item,
        ]),
      );
      return {
        query: characters,
        kanji: wanted.flatMap((character) => answered.get(character) ?? []),
        missing: wanted.filter((character) => !answered.has(character)),
      };
    },
    render: (result) => renderKanjiLookup(kanjiDictionary, result),
  });
}

export function entryEndpoint(dictionary: Dictionary): DictionaryEndpoint {
  return {
    slug: dictionary.slug,
    name: dictionary.name,
    languageName: dictionary.languageName,
    tools: [
      lookupWordTool(dictionary),
      ...(dictionary.kanji ? [lookupKanjiTool(dictionary.kanji)] : []),
    ],
  };
}
