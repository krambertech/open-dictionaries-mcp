import { type Dictionary, DictionaryUnavailable, type Entry } from "@open-dictionaries/core";
import { z } from "zod";
import { HEADWORD_LABEL } from "./build.ts";
import { EDITIONS, type EditionCode } from "./editions.ts";
import { toEntry } from "./normalize.ts";
import { EntryRow, MetaRow, StoredEntry } from "./schemas.ts";

export { buildSql, SWAP, UNNAMED_FORM_LABEL, writeSql } from "./build.ts";
export { EDITIONS, type Edition, type EditionCode, isEditionCode } from "./editions.ts";
export { senseIndexCovers, wiktionaryUrl } from "./normalize.ts";

export type Query = (sql: string, params: readonly string[]) => Promise<unknown[]>;

export interface WiktionaryOptions {
  edition: EditionCode;
  query: Query;
}

export const MAX_ENTRIES = 10;

const LOOKUP_SQL = `SELECT entry.homonym AS homonym, entry.body AS body, form.text AS form, form.label AS label
FROM form JOIN entry ON entry.id = form.id
WHERE form.text = ?
ORDER BY form.label = '${HEADWORD_LABEL}' DESC, entry.id
LIMIT ${MAX_ENTRIES}`;

const TYPEWRITER_APOSTROPHE = "'";
const TYPOGRAPHIC_APOSTROPHE = "’";

export function spellings(text: string, locale: string): string[] {
  const lower = text.toLocaleLowerCase(locale);
  const capitalised = `${lower.charAt(0).toLocaleUpperCase(locale)}${lower.slice(1)}`;
  return [
    ...new Set(
      [text, lower, capitalised].flatMap((spelling) => [
        spelling,
        spelling.replaceAll(TYPEWRITER_APOSTROPHE, TYPOGRAPHIC_APOSTROPHE),
        spelling.replaceAll(TYPOGRAPHIC_APOSTROPHE, TYPEWRITER_APOSTROPHE),
      ]),
    ),
  ];
}

export function createWiktionary({ edition: code, query }: WiktionaryOptions): Dictionary {
  const edition = EDITIONS[code];

  async function ask(sql: string, params: readonly string[]): Promise<unknown[]> {
    try {
      return await query(sql, params);
    } catch {
      throw new DictionaryUnavailable(edition.name, 503);
    }
  }

  async function rowsFor(text: string): Promise<EntryRow[]> {
    for (const spelling of spellings(text, edition.code)) {
      const rows = z.array(EntryRow).parse(await ask(LOOKUP_SQL, [spelling]));
      if (rows.length > 0) return rows;
    }
    return [];
  }

  return {
    slug: edition.slug,
    name: edition.name,
    languageName: edition.languageName,
    matchesInflectedForms: true,
    async lookup(text) {
      const [rows, metaRows] = await Promise.all([
        rowsFor(text),
        ask("SELECT key, value FROM meta WHERE key = 'release'", []),
      ]);
      const release = z
        .array(MetaRow)
        .parse(metaRows)
        .find((row) => row.key === "release")?.value;
      if (release === undefined) throw new DictionaryUnavailable(edition.name, 503);

      return rows.flatMap((row): Entry[] => {
        const stored = StoredEntry.parse(JSON.parse(row.body));
        const matchedForm =
          row.label === HEADWORD_LABEL ? undefined : { form: row.form, label: row.label };
        const entry = toEntry(edition, stored, {
          homonym: row.homonym,
          release,
          ...(matchedForm ? { matchedForm } : {}),
        });
        return entry ? [entry] : [];
      });
    },
  };
}
