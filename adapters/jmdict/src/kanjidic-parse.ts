import { ATTRIBUTE, decode, ELEMENT } from "./parse.ts";

export const KANJIDIC_RELEASE_KEY = "kanjidic2_release";

export interface KanjidicHeader {
  release: string | undefined;
}

export interface ParsedKanji {
  literal: string;
  on: string[];
  kun: string[];
  nanori: string[];
  meanings: string[];
  strokeCounts: number[];
  grade?: number;
  jlpt?: number;
  freq?: number;
}

const READING_TYPES = { ja_on: "on", ja_kun: "kun" } as const;

function attribute(attributes: string, name: string): string | undefined {
  return [...attributes.matchAll(ATTRIBUTE)].find(([, key]) => key === name)?.[2];
}

export function* parseKanjidic(lines: Iterable<string>): Generator<ParsedKanji, void, undefined> {
  let kanji: ParsedKanji | undefined;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === "<character>") {
      kanji = { literal: "", on: [], kun: [], nanori: [], meanings: [], strokeCounts: [] };
      continue;
    }
    if (kanji === undefined) continue;
    if (line === "</character>") {
      yield kanji;
      kanji = undefined;
      continue;
    }
    const match = ELEMENT.exec(line);
    if (match === null) continue;
    const [, name, attributes = "", body = ""] = match;
    const value = decode(body);
    switch (name) {
      case "literal":
        kanji.literal = value;
        break;
      case "grade":
        kanji.grade = Number(value);
        break;
      case "stroke_count":
        kanji.strokeCounts.push(Number(value));
        break;
      case "freq":
        kanji.freq = Number(value);
        break;
      case "jlpt":
        kanji.jlpt = Number(value);
        break;
      case "reading": {
        const type = attribute(attributes, "r_type");
        if (type === "ja_on" || type === "ja_kun") kanji[READING_TYPES[type]].push(value);
        break;
      }
      case "meaning":
        if (attribute(attributes, "m_lang") === undefined) kanji.meanings.push(value);
        break;
      case "nanori":
        kanji.nanori.push(value);
        break;
    }
  }
}

export function parseKanjidicHeader(lines: Iterable<string>): KanjidicHeader {
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const created = /^<date_of_creation>(\d{4}-\d{2}-\d{2})<\/date_of_creation>$/.exec(line);
    if (created?.[1] !== undefined) return { release: created[1] };
    if (line === "<character>") break;
  }
  return { release: undefined };
}
