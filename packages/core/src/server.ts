import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Dictionary, KanjiDictionary } from "./dictionary";
import { Level, LookupResult } from "./entry";
import { KanjiResult } from "./kanji";
import { renderKanjiLookup, renderLookup } from "./render";

export const SERVER_VERSION = "0.1.0";

export interface ServerIcon {
  src: string;
  mimeType: string;
  sizes: string[];
}

export interface ServerListing {
  title?: string;
  websiteUrl?: string;
  icons?: ServerIcon[];
}

export function createDictionaryServer(
  dictionary: Dictionary,
  listing: ServerListing = {},
): McpServer {
  const server = new McpServer({
    name: `${dictionary.slug}-dictionary`,
    version: SERVER_VERSION,
    ...listing,
  });

  server.registerTool(
    "lookup_word",
    {
      title: `Look up a ${dictionary.languageName} word in ${dictionary.name}`,
      description: dictionary.matchesInflectedForms
        ? `Use when the user asks what a ${dictionary.languageName} word means, gives an inflected form and wants its base word, or needs examples, synonyms or translations. Accepts any form of the word. Set level to "learner" for the simpler senses and examples written for language learners.`
        : `Use when the user asks what a ${dictionary.languageName} word means, how it is written or read, or needs its senses. Pass the dictionary form of the word: inflected forms are not matched.`,
      inputSchema: z.object({
        query: z.string().trim().min(1).max(100),
        level: Level.default("full"),
      }),
      outputSchema: LookupResult,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query, level }) => {
      const result = { query, level, entries: await dictionary.lookup(query, level) };
      return {
        content: [{ type: "text", text: renderLookup(dictionary, result) }],
        structuredContent: result,
      };
    },
  );

  if (dictionary.kanji) registerKanjiTool(server, dictionary.kanji);

  return server;
}

export const MAX_KANJI_QUERY = 20;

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

function registerKanjiTool(server: McpServer, kanjiDictionary: KanjiDictionary): void {
  server.registerTool(
    "lookup_kanji",
    {
      title: `Look up kanji in ${kanjiDictionary.name}`,
      description:
        "Use when the user asks about a kanji character itself: its on and kun readings, meanings, stroke count, school grade, JLPT level or how common it is. Pass one or more kanji, such as 日 or 食堂; each is described separately. For what a word means, use lookup_word.",
      inputSchema: z.object({
        characters: z.string().trim().min(1).max(MAX_KANJI_QUERY),
      }),
      outputSchema: KanjiResult,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ characters }) => {
      const wanted = distinctCharacters(characters);
      const answered = new Map(
        (wanted.length > 0 ? await kanjiDictionary.lookup(wanted) : []).map((item) => [
          item.character,
          item,
        ]),
      );
      const result = {
        query: characters,
        kanji: wanted.flatMap((character) => answered.get(character) ?? []),
        missing: wanted.filter((character) => !answered.has(character)),
      };
      return {
        content: [{ type: "text", text: renderKanjiLookup(kanjiDictionary, result) }],
        structuredContent: result,
      };
    },
  );
}
