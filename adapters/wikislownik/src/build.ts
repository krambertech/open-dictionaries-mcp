import { formLabel, TRANSLATION_LANGUAGES } from "./labels.ts";
import { RawRecord, StoredEntry } from "./schemas.ts";

export const TABLES = ["entry", "form", "meta"] as const;
export const STATEMENT_BYTES = 30_000;
export const MAX_ROW_BYTES = 90_000;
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
    .map((part) =>
      part
        .trim()
        .replace(/^(?:albo|także)\s+/, "")
        .replace(/^\(.*?\)\s*/, ""),
    )
    .filter((part) => /\p{L}/u.test(part) && !part.startsWith("-"));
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

export interface Skipped {
  word: string;
  reason: string;
}

function polishRecord(line: string): RawRecord | Skipped | undefined {
  if (!line.includes('"pl"')) return undefined;
  const json: unknown = JSON.parse(line);
  if (typeof json !== "object" || json === null || !("lang_code" in json)) return undefined;
  if (json.lang_code !== "pl") return undefined;
  const parsed = RawRecord.safeParse(json);
  if (!parsed.success) {
    const word = "word" in json && typeof json.word === "string" ? json.word : "(no word)";
    return { word, reason: parsed.error.issues.map((issue) => issue.path.join(".")).join(", ") };
  }
  return parsed.data.senses.some((sense) => sense.glosses.length > 0) ? parsed.data : undefined;
}

function homonymNumber(record: RawRecord, used: Set<number>): number {
  const first = record.senses.find((sense) => sense.glosses.length > 0)?.sense_index;
  const numbered = Number.parseInt(first ?? "", 10);
  if (numbered > 0 && !used.has(numbered)) return numbered;
  return Math.max(0, ...used) + 1;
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
    if (rowBytes > MAX_ROW_BYTES) throw new RangeError(`row of ${rowBytes} bytes`);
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
  skipped: Skipped[];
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
  const homonyms = new Map<string, Set<number>>();
  const skipped: Skipped[] = [];
  let entryCount = 0;
  let formCount = 0;

  for await (const line of lines) {
    const record = polishRecord(line);
    if (!record) continue;
    if ("reason" in record) {
      skipped.push(record);
      continue;
    }
    const used = homonyms.get(record.word) ?? new Set();
    const homonym = homonymNumber(record, used);
    const row = `(${entryCount + 1},${homonym},${literal(compactJson(toStored(record)))})`;
    try {
      entries.add(row);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      skipped.push({ word: record.word, reason: error.message });
      continue;
    }
    homonyms.set(record.word, used.add(homonym));
    entryCount += 1;
    for (const [text, label] of formLabels(record)) {
      formCount += 1;
      forms.add(`(${literal(text)},${entryCount},${literal(label)})`);
    }
  }

  const index = `form_text_${release.replaceAll("-", "")}`;
  const load = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table}_next;`),
    "CREATE TABLE entry_next (id INTEGER PRIMARY KEY, homonym INTEGER NOT NULL, body TEXT NOT NULL);",
    "CREATE TABLE form_next (text TEXT NOT NULL, id INTEGER NOT NULL, label TEXT NOT NULL);",
    "CREATE TABLE meta_next (key TEXT PRIMARY KEY, value TEXT NOT NULL);",
    `INSERT INTO meta_next (key, value) VALUES ('release', ${literal(release)});`,
    ...entries.flush(),
    ...forms.flush(),
    `DROP INDEX IF EXISTS ${index};`,
    `CREATE INDEX ${index} ON form_next (text);`,
  ];
  const swap = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table};`),
    ...TABLES.map((table) => `ALTER TABLE ${table}_next RENAME TO ${table};`),
  ];
  return { release, entryCount, formCount, skipped, load, swap };
}
