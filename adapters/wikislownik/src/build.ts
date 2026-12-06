import { formLabel, TRANSLATION_LANGUAGES } from "./labels.ts";
import { RawRecord, StoredEntry } from "./schemas.ts";

export const TABLES = ["entry", "form", "meta"] as const;
export const STATEMENT_BYTES = 30_000;
export const HEADWORD_LABEL = "";
const encoder = new TextEncoder();

function literal(value: string | number): string {
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

function compactJson(entry: StoredEntry): string {
  return JSON.stringify(entry, (_key, value: unknown) =>
    (Array.isArray(value) && value.length === 0) || value === null ? undefined : value,
  );
}

export function cleanForm(form: string): string[] {
  return form
    .replace(/\^\(.*?\)/g, "")
    .split(/\s*[/,]\s*|\s+(?:albo|także)\s+/)
    .map((part) => part.trim().replace(/^(?:albo|także)\s+/, ""))
    .filter((part) => part.length > 0 && !part.startsWith("-"));
}

function formLabels(record: RawRecord): Map<string, string> {
  const labels = new Map<string, Set<string>>([[record.word, new Set([HEADWORD_LABEL])]]);
  for (const form of record.forms) {
    for (const text of cleanForm(form.form)) {
      if (text === record.word) continue;
      const label = formLabel(form.tags);
      if (label.length === 0) continue;
      labels.set(text, (labels.get(text) ?? new Set()).add(label));
    }
  }
  return new Map([...labels].map(([text, set]) => [text, [...set].join(" or ")]));
}

function toStored(record: RawRecord): StoredEntry {
  return StoredEntry.parse({
    ...record,
    translations: record.translations.filter((translation) =>
      TRANSLATION_LANGUAGES.has(translation.lang_code),
    ),
  });
}

function polishRecord(line: string): RawRecord | undefined {
  if (!line.includes('"pl"')) return undefined;
  const json: unknown = JSON.parse(line);
  if (typeof json !== "object" || json === null || !("lang_code" in json)) return undefined;
  if (json.lang_code !== "pl") return undefined;
  const record = RawRecord.parse(json);
  return record.senses.some((sense) => sense.glosses.length > 0) ? record : undefined;
}

function batch(table: string, columns: string, statementBytes: number) {
  const statements: string[] = [];
  let values: string[] = [];
  let size = 0;

  function flush(): string[] {
    if (values.length > 0) {
      statements.push(`INSERT INTO ${table}_next ${columns} VALUES ${values.join(",")};`);
    }
    values = [];
    size = 0;
    return statements;
  }

  function add(row: string): void {
    const rowBytes = encoder.encode(row).length;
    if (values.length > 0 && size + rowBytes > statementBytes) flush();
    values.push(row);
    size += rowBytes;
  }

  return { add, flush };
}

export interface Build {
  release: string;
  entryCount: number;
  formCount: number;
  load: string[];
  swap: string[];
}

export async function buildSql(
  lines: Iterable<string> | AsyncIterable<string>,
  release: string,
  statementBytes = STATEMENT_BYTES,
): Promise<Build> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(release)) {
    throw new Error(`The release "${release}" is not a YYYY-MM-DD date.`);
  }
  const entries = batch("entry", "(id, homonym, body)", statementBytes);
  const forms = batch("form", "(text, id, label)", statementBytes);
  const homonyms = new Map<string, number>();
  let entryCount = 0;
  let formCount = 0;

  for await (const line of lines) {
    const record = polishRecord(line);
    if (!record) continue;
    entryCount += 1;
    const homonym = (homonyms.get(record.word) ?? 0) + 1;
    homonyms.set(record.word, homonym);
    entries.add(`(${entryCount},${homonym},${literal(compactJson(toStored(record)))})`);
    for (const [text, label] of formLabels(record)) {
      formCount += 1;
      forms.add(`(${literal(text)},${entryCount},${literal(label)})`);
    }
  }

  const load = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table}_next;`),
    "CREATE TABLE entry_next (id INTEGER PRIMARY KEY, homonym INTEGER NOT NULL, body TEXT NOT NULL);",
    "CREATE TABLE form_next (text TEXT NOT NULL, id INTEGER NOT NULL, label TEXT NOT NULL);",
    "CREATE TABLE meta_next (key TEXT PRIMARY KEY, value TEXT NOT NULL);",
    `INSERT INTO meta_next (key, value) VALUES ('release', ${literal(release)});`,
    ...entries.flush(),
    ...forms.flush(),
  ];
  const swap = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table};`),
    ...TABLES.map((table) => `ALTER TABLE ${table}_next RENAME TO ${table};`),
    "CREATE INDEX form_text ON form (text);",
  ];
  return { release, entryCount, formCount, load, swap };
}
