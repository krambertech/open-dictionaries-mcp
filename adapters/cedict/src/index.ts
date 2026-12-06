import {
  type Dictionary,
  DictionaryUnavailable,
  type Entry,
  type MatchedForm,
} from "@open-dictionaries/core";
import { z } from "zod";
import { FormRank } from "./build.ts";
import { toEntry } from "./normalize.ts";
import { parseLine } from "./parse.ts";
import { pinyinKeys } from "./pinyin.ts";
import { EntryRow, MetaRow } from "./schemas.ts";

export { buildSql } from "./build.ts";
export { mdbgUrl, SOURCE } from "./normalize.ts";
export { withToneMarks } from "./pinyin.ts";

export type Query = (sql: string, params: readonly string[]) => Promise<unknown[]>;

export interface CedictOptions {
  query: Query;
}

const NAME = "CC-CEDICT";
export const MAX_ENTRIES = 10;

const LOOKUP_SQL = `SELECT entry.homonym AS homonym, entry.line AS line, MIN(form.rank) AS rank
FROM form JOIN entry ON entry.id = form.id
WHERE form.text IN (?, ?)
GROUP BY entry.id
ORDER BY rank, entry.length, entry.senses DESC, entry.id
LIMIT ${MAX_ENTRIES}`;

const MATCH_LABELS = new Map<number, string>([
  [FormRank.traditional, "the traditional form"],
  [FormRank.pinyin, "the pinyin"],
  [FormRank.tonelessPinyin, "the pinyin, without tones,"],
]);

async function ask(query: Query, sql: string, params: readonly string[]): Promise<unknown[]> {
  try {
    return await query(sql, params);
  } catch {
    throw new DictionaryUnavailable(NAME, 503);
  }
}

function searchKeys(text: string): [string, string] {
  const keys = pinyinKeys(text);
  if (!keys) return [text, text];
  return [text, keys.toned ?? keys.toneless];
}

export function createCedict({ query }: CedictOptions): Dictionary {
  return {
    slug: "cedict",
    name: NAME,
    languageName: "Chinese",
    matchesInflectedForms: false,
    async lookup(text) {
      const [rows, metaRows] = await Promise.all([
        ask(query, LOOKUP_SQL, searchKeys(text)),
        ask(query, "SELECT key, value FROM meta WHERE key = 'release'", []),
      ]);
      const release = z
        .array(MetaRow)
        .parse(metaRows)
        .find((row) => row.key === "release")?.value;
      if (release === undefined) throw new DictionaryUnavailable(NAME, 503);

      return z
        .array(EntryRow)
        .parse(rows)
        .flatMap((row): Entry[] => {
          const line = parseLine(row.line);
          if (!line) return [];
          const label = MATCH_LABELS.get(row.rank);
          const matchedForm: MatchedForm | undefined =
            label === undefined ? undefined : { form: text, label };
          const entry = toEntry(line, {
            homonym: row.homonym,
            release,
            ...(matchedForm ? { matchedForm } : {}),
          });
          return entry ? [entry] : [];
        });
    },
  };
}
