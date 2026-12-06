import {
  DictionaryUnavailable,
  type Kanji,
  type KanjiDictionary,
  KanjiGrade,
  OldJlptLevel,
} from "@open-dictionaries/core";
import { z } from "zod";
import { KANJIDIC_RELEASE_KEY } from "./kanjidic-parse.ts";
import { ask, type Query } from "./query.ts";
import { KanjiRow, MetaRow, RawKanji } from "./schemas.ts";

export const KANJIDIC_SOURCE = {
  name: "KANJIDIC2",
  publisher: "Electronic Dictionary Research and Development Group",
  license: "CC BY-SA 4.0",
  notice:
    "KANJIDIC2 is the property of the EDRDG and is used in conformance with the Group's licence: https://www.edrdg.org/edrdg/licence.html. Project: https://www.edrdg.org/wiki/index.php/KANJIDIC_Project. License: https://creativecommons.org/licenses/by-sa/4.0/. Adapted: Japanese readings, English meanings, stroke count, grade, JLPT level and frequency only; changes listed at https://github.com/krambertech/open-dictionaries-mcp/blob/main/docs/data-sources.md#kanjidic2-japanese-kanji",
} as const;

export function wwwjdicKanjiUrl(character: string): string {
  const codePoint = character.codePointAt(0) ?? 0;
  return `https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MKU${codePoint.toString(16)}`;
}

export function toKanji(raw: RawKanji, release: string): Kanji {
  const grade = KanjiGrade.safeParse(raw.grade);
  const oldJlptLevel = OldJlptLevel.safeParse(raw.jlpt);
  return {
    character: raw.literal,
    onReadings: raw.on,
    kunReadings: raw.kun,
    nameReadings: raw.nanori,
    meanings: raw.meanings,
    strokeCount: raw.strokeCount,
    ...(grade.success ? { grade: grade.data } : {}),
    ...(oldJlptLevel.success ? { oldJlptLevel: oldJlptLevel.data } : {}),
    ...(raw.freq === undefined ? {} : { frequencyRank: raw.freq }),
    source: {
      ...KANJIDIC_SOURCE,
      dataset: `KANJIDIC2 ${release}`,
      url: wwwjdicKanjiUrl(raw.literal),
      retrievedAt: release,
    },
  };
}

export function createKanjidic(query: Query): KanjiDictionary {
  return {
    name: KANJIDIC_SOURCE.name,
    async lookup(characters) {
      if (characters.length === 0) return [];
      const placeholders = characters.map(() => "?").join(", ");
      const [rows, metaRows] = await Promise.all([
        ask(
          KANJIDIC_SOURCE.name,
          query,
          `SELECT body FROM kanji WHERE literal IN (${placeholders})`,
          characters,
        ),
        ask(KANJIDIC_SOURCE.name, query, "SELECT key, value FROM meta WHERE key = ?", [
          KANJIDIC_RELEASE_KEY,
        ]),
      ]);
      const release = z.array(MetaRow).parse(metaRows)[0]?.value;
      if (release === undefined) throw new DictionaryUnavailable(KANJIDIC_SOURCE.name, 503);
      const found = new Map(
        z
          .array(KanjiRow)
          .parse(rows)
          .map((row) => RawKanji.parse(JSON.parse(row.body)))
          .map((raw) => [raw.literal, toKanji(raw, release)]),
      );
      return characters.flatMap((character) => found.get(character) ?? []);
    },
  };
}
