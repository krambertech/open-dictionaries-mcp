import { CROSS_REFERENCE_LABEL } from "./labels.ts";
import { type CrossReference, headwordOf, RANK, readArticle } from "./read.ts";
import type { StoredEntry } from "./schemas.ts";

export const TABLES = ["entry", "form", "meta"] as const;
export const STATEMENT_BYTES = 30_000;
export const MAX_ROW_BYTES = 90_000;
const ARTICLE = /<Article\b[\s\S]*?<\/Article>/g;
const encoder = new TextEncoder();

function literal(value: string | number): string {
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

function compactJson(entry: StoredEntry): string {
  return JSON.stringify(entry, (_key, value: unknown) =>
    (Array.isArray(value) && value.length === 0) || value === null || value === undefined
      ? undefined
      : value,
  );
}

function batch(table: string, columns: string, statementBytes: number) {
  const statements: string[] = [];
  const head = `INSERT INTO ${table}_next ${columns} VALUES `;
  const emptySize = encoder.encode(`${head};`).length;
  let values: string[] = [];
  let size = emptySize;

  function flush(): string[] {
    if (values.length > 0) statements.push(`${head}${values.join(",")};`);
    values = [];
    size = emptySize;
    return statements;
  }

  function add(row: string): void {
    const rowBytes = encoder.encode(row).length;
    if (rowBytes > MAX_ROW_BYTES) throw new RangeError(`row of ${rowBytes} bytes`);
    const separator = values.length > 0 ? 1 : 0;
    if (values.length > 0 && size + separator + rowBytes > statementBytes) flush();
    size += (values.length > 0 ? 1 : 0) + rowBytes;
    values.push(row);
  }

  return { add, flush };
}

function homonymNumber(variant: number | undefined, used: Set<number>): number {
  if (variant !== undefined && !used.has(variant)) return variant;
  return used.has(1) ? Math.max(...used) + 1 : 1;
}

export interface Skipped {
  word: string;
  reason: string;
}

export interface Build {
  release: string;
  entryCount: number;
  formCount: number;
  referenceCount: number;
  skipped: Skipped[];
  load: string[];
  swap: string[];
}

export function buildSql(xml: string, release: string, statementBytes = STATEMENT_BYTES): Build {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(release)) {
    throw new Error(`The release "${release}" is not a YYYY-MM-DD date.`);
  }
  const entries = batch("entry", "(id, homonym, body)", statementBytes);
  const forms = batch("form", "(text, id, label, rank)", statementBytes);
  const homonyms = new Map<string, Set<number>>();
  const skipped: Skipped[] = [];
  let entryCount = 0;
  let formCount = 0;
  const crossReferences: CrossReference[] = [];
  const idsByHeadword = new Map<string, { id: number; homonym: number }[]>();
  const indexed = new Set<string>();

  for (const [articleXml] of xml.matchAll(ARTICLE)) {
    let article;
    try {
      article = readArticle(articleXml);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      skipped.push({ word: headwordOf(articleXml), reason });
      continue;
    }
    if (!("entry" in article)) {
      crossReferences.push(article);
      continue;
    }
    const { entry, variant } = article;
    const used = homonyms.get(entry.headword) ?? new Set();
    const homonym = homonymNumber(variant, used);
    try {
      entries.add(`(${entryCount + 1},${homonym},${literal(compactJson(entry))})`);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      skipped.push({ word: entry.headword, reason: error.message });
      continue;
    }
    homonyms.set(entry.headword, used.add(homonym));
    entryCount += 1;
    idsByHeadword.set(entry.headword, [
      ...(idsByHeadword.get(entry.headword) ?? []),
      { id: entryCount, homonym },
    ]);
    for (const [text, { label, rank }] of article.forms) {
      formCount += 1;
      indexed.add(`${text}\n${entryCount}`);
      forms.add(`(${literal(text)},${entryCount},${literal(label)},${rank})`);
    }
  }

  for (const { word, targets } of crossReferences) {
    for (const target of targets) {
      const candidates = idsByHeadword.get(target.headword) ?? [];
      for (const { id, homonym } of candidates) {
        if (target.homonym !== undefined && target.homonym !== homonym) continue;
        if (word.length === 0 || indexed.has(`${word}\n${id}`)) continue;
        indexed.add(`${word}\n${id}`);
        formCount += 1;
        forms.add(`(${literal(word)},${id},${literal(CROSS_REFERENCE_LABEL)},${RANK.form})`);
      }
    }
  }

  const index = `form_text_${release.replaceAll("-", "")}`;
  const load = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table}_next;`),
    "CREATE TABLE entry_next (id INTEGER PRIMARY KEY, homonym INTEGER NOT NULL, body TEXT NOT NULL);",
    "CREATE TABLE form_next (text TEXT NOT NULL, id INTEGER NOT NULL, label TEXT NOT NULL, rank INTEGER NOT NULL);",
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
  return {
    release,
    entryCount,
    formCount,
    referenceCount: crossReferences.length,
    skipped,
    load,
    swap,
  };
}
