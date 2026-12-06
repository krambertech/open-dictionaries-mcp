import { type Dictionary, DictionaryUnavailable, type Entry } from "@open-dictionaries/core";
import { z } from "zod";
import { HEADWORD_LABEL } from "./build.ts";
import { toEntry } from "./normalize.ts";
import { EntryRow, MetaRow, StoredEntry } from "./schemas.ts";

export { buildSql, cleanForm } from "./build.ts";
export { SOURCE, senseIndexCovers, wikislownikUrl } from "./normalize.ts";

export type Query = (sql: string, params: readonly string[]) => Promise<unknown[]>;

export interface WikislownikOptions {
  query: Query;
}

const NAME = "Wikisłownik";
export const MAX_ENTRIES = 10;

const LOOKUP_SQL = `SELECT entry.id AS id, entry.homonym AS homonym, entry.body AS body, form.text AS form, form.label AS label
FROM form JOIN entry ON entry.id = form.id
WHERE form.text = ?
ORDER BY form.label = '${HEADWORD_LABEL}' DESC, entry.id
LIMIT ${MAX_ENTRIES}`;

async function ask(query: Query, sql: string, params: readonly string[]): Promise<unknown[]> {
  try {
    return await query(sql, params);
  } catch {
    throw new DictionaryUnavailable(NAME, 503);
  }
}

export function createWikislownik({ query }: WikislownikOptions): Dictionary {
  async function rowsFor(text: string): Promise<EntryRow[]> {
    const rows = z.array(EntryRow).parse(await ask(query, LOOKUP_SQL, [text]));
    const lower = text.toLocaleLowerCase("pl");
    if (rows.length > 0 || lower === text) return rows;
    return z.array(EntryRow).parse(await ask(query, LOOKUP_SQL, [lower]));
  }

  return {
    slug: "wikislownik",
    name: NAME,
    languageName: "Polish",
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

      return rows.flatMap((row): Entry[] => {
        const stored = StoredEntry.parse(JSON.parse(row.body));
        const matchedForm =
          row.label === HEADWORD_LABEL ? undefined : { form: row.form, label: row.label };
        const entry = toEntry(stored, {
          id: row.id,
          homonym: row.homonym,
          release,
          ...(matchedForm ? { matchedForm } : {}),
        });
        return entry ? [entry] : [];
      });
    },
  };
}
