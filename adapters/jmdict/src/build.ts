import { parseEntries, parseHeader } from "./parse.ts";
import type { RawEntry } from "./schemas.ts";

export const TABLES = ["entry", "form", "meta"] as const;
export const STATEMENT_BYTES = 30_000;
const encoder = new TextEncoder();

function literal(value: string | number): string {
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

export function compactJson(entry: RawEntry): string {
  return JSON.stringify(entry, (_key, value: unknown) =>
    (Array.isArray(value) && value.length === 0) || value === false ? undefined : value,
  );
}

function* batched(
  table: string,
  columns: string,
  rows: Iterable<string>,
  statementBytes: number,
): Generator<string> {
  let values: string[] = [];
  let size = 0;
  for (const row of rows) {
    const rowBytes = encoder.encode(row).length;
    if (values.length > 0 && size + rowBytes > statementBytes) {
      yield `INSERT INTO ${table}_next ${columns} VALUES ${values.join(",")};`;
      values = [];
      size = 0;
    }
    values.push(row);
    size += rowBytes;
  }
  if (values.length > 0) yield `INSERT INTO ${table}_next ${columns} VALUES ${values.join(",")};`;
}

function* formRows(entries: RawEntry[]): Generator<string> {
  for (const entry of entries) {
    const texts = new Set([...entry.writings, ...entry.readings].map((form) => form.text));
    for (const text of texts) yield `(${literal(text)},${entry.seq})`;
  }
}

export interface Build {
  release: string;
  entryCount: number;
  load: string[];
  swap: string[];
}

export function buildSql(lines: string[], statementBytes = STATEMENT_BYTES): Build {
  const header = parseHeader(lines);
  if (header.release === undefined) throw new Error("The file has no 'JMdict created' date.");
  const entries = [...parseEntries(lines)];
  const load = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table}_next;`),
    "CREATE TABLE entry_next (seq INTEGER PRIMARY KEY, body TEXT NOT NULL);",
    "CREATE TABLE form_next (text TEXT NOT NULL, seq INTEGER NOT NULL);",
    "CREATE TABLE meta_next (key TEXT PRIMARY KEY, value TEXT NOT NULL);",
    `INSERT INTO meta_next (key, value) VALUES ('release', ${literal(header.release)}), ('entities', ${literal(JSON.stringify(header.entities))});`,
    ...batched(
      "entry",
      "(seq, body)",
      entries.map((entry) => `(${entry.seq},${literal(compactJson(entry))})`),
      statementBytes,
    ),
    ...batched("form", "(text, seq)", formRows(entries), statementBytes),
  ];
  const swap = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table};`),
    ...TABLES.map((table) => `ALTER TABLE ${table}_next RENAME TO ${table};`),
    "CREATE INDEX form_text ON form (text);",
  ];
  return { release: header.release, entryCount: entries.length, load, swap };
}
