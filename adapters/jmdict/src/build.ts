import {
  KANJIDIC_RELEASE_KEY,
  type ParsedKanji,
  parseKanjidic,
  parseKanjidicHeader,
} from "./kanjidic-parse.ts";
import { parseEntries, parseHeader } from "./parse.ts";
import { RawKanji, type RawEntry } from "./schemas.ts";

export const TABLES = ["entry", "form", "kanji", "meta"] as const;
export const STATEMENT_BYTES = 30_000;
const encoder = new TextEncoder();

function literal(value: string | number): string {
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

export function compactJson(entry: RawEntry | RawKanji): string {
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

export interface Sources {
  jmdict: string[];
  kanjidic2: string[];
}

export interface Build {
  release: string;
  entryCount: number;
  kanjiRelease: string;
  kanjiCount: number;
  skippedKanji: string[];
  load: string[];
  swap: string[];
}

function toRawKanji({ strokeCounts: [strokeCount], ...kanji }: ParsedKanji) {
  return RawKanji.safeParse({ ...kanji, strokeCount });
}

export function buildSql(sources: Sources, statementBytes = STATEMENT_BYTES): Build {
  const header = parseHeader(sources.jmdict);
  if (header.release === undefined) throw new Error("The file has no 'JMdict created' date.");
  const kanjiHeader = parseKanjidicHeader(sources.kanjidic2);
  if (kanjiHeader.release === undefined) {
    throw new Error("The KANJIDIC2 file has no date_of_creation.");
  }
  const entries = [...parseEntries(sources.jmdict)];
  const kanji: RawKanji[] = [];
  const skippedKanji: string[] = [];
  for (const parsed of parseKanjidic(sources.kanjidic2)) {
    const result = toRawKanji(parsed);
    if (result.success) kanji.push(result.data);
    else skippedKanji.push(parsed.literal);
  }
  const load = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table}_next;`),
    "CREATE TABLE entry_next (seq INTEGER PRIMARY KEY, body TEXT NOT NULL);",
    "CREATE TABLE form_next (text TEXT NOT NULL, seq INTEGER NOT NULL);",
    "CREATE TABLE kanji_next (literal TEXT PRIMARY KEY, body TEXT NOT NULL);",
    "CREATE TABLE meta_next (key TEXT PRIMARY KEY, value TEXT NOT NULL);",
    `INSERT INTO meta_next (key, value) VALUES ('release', ${literal(header.release)}), ('entities', ${literal(JSON.stringify(header.entities))}), (${literal(KANJIDIC_RELEASE_KEY)}, ${literal(kanjiHeader.release)});`,
    ...batched(
      "entry",
      "(seq, body)",
      entries.map((entry) => `(${entry.seq},${literal(compactJson(entry))})`),
      statementBytes,
    ),
    ...batched("form", "(text, seq)", formRows(entries), statementBytes),
    ...batched(
      "kanji",
      "(literal, body)",
      kanji.map((item) => `(${literal(item.literal)},${literal(compactJson(item))})`),
      statementBytes,
    ),
  ];
  const swap = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table};`),
    ...TABLES.map((table) => `ALTER TABLE ${table}_next RENAME TO ${table};`),
    "CREATE INDEX form_text ON form (text);",
  ];
  return {
    release: header.release,
    entryCount: entries.length,
    kanjiRelease: kanjiHeader.release,
    kanjiCount: kanji.length,
    skippedKanji,
    load,
    swap,
  };
}
