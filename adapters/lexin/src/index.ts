import { type Dictionary, DictionaryUnavailable, type Entry } from "@open-dictionaries/core";
import { z } from "zod";
import { HEADWORD_LABEL } from "./labels.ts";
import { toEntry } from "./normalize.ts";
import { EntryRow, MetaRow, StoredEntry } from "./schemas.ts";

export { buildSql } from "./build.ts";
export { lexinUrl, SOURCE } from "./normalize.ts";

export type Query = (sql: string, params: readonly string[]) => Promise<unknown[]>;

export interface LexinOptions {
  query: Query;
}

const NAME = "Lexin";
export const MAX_ENTRIES = 10;

const LOOKUP_SQL = `SELECT entry.homonym AS homonym, entry.body AS body, form.text AS form, form.label AS label
FROM form JOIN entry ON entry.id = form.id
WHERE form.text = ?
ORDER BY form.rank, entry.id
LIMIT ${MAX_ENTRIES}`;

async function ask(query: Query, sql: string, params: readonly string[]): Promise<unknown[]> {
  try {
    return await query(sql, params);
  } catch {
    throw new DictionaryUnavailable(NAME, 503);
  }
}

export function createLexin({ query }: LexinOptions): Dictionary {
  async function rowsFor(text: string): Promise<EntryRow[]> {
    const rows = z.array(EntryRow).parse(await ask(query, LOOKUP_SQL, [text]));
    const lower = text.toLocaleLowerCase("sv");
    if (rows.length > 0 || lower === text) return rows;
    return z.array(EntryRow).parse(await ask(query, LOOKUP_SQL, [lower]));
  }

  return {
    slug: "lexin",
    name: NAME,
    languageName: "Swedish",
    matchesInflectedForms: true,
    async lookup(text) {
      const [rows, metaRows] = await Promise.all([
        rowsFor(text),
        ask(query, "SELECT key, value FROM meta WHERE key = 'release'", []),
      ]);
      const release = z
        .array(MetaRow)
        .parse(metaRows)
        .find((row) => row.key === "release")?.value;
      if (release === undefined) throw new DictionaryUnavailable(NAME, 503);

      return rows.map((row): Entry => {
        const matchedForm =
          row.label === HEADWORD_LABEL ? undefined : { form: row.form, label: row.label };
        return toEntry(StoredEntry.parse(JSON.parse(row.body)), {
          homonym: row.homonym,
          release,
          ...(matchedForm ? { matchedForm } : {}),
        });
      });
    },
  };
}
