import { partsOf } from "./normalize.ts";
import { type CedictLine, parseLine, parseRelease } from "./parse.ts";
import { pinyinKeys } from "./pinyin.ts";

export const TABLES = ["entry", "form", "meta"] as const;
export const STATEMENT_BYTES = 30_000;

export const FormRank = {
  simplified: 0,
  traditional: 1,
  pinyin: 2,
  tonelessPinyin: 3,
} as const;
export type FormRank = (typeof FormRank)[keyof typeof FormRank];

const encoder = new TextEncoder();

function literal(value: string | number): string {
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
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

export function formsOf(line: CedictLine): Map<string, FormRank> {
  const forms = new Map<string, FormRank>([[line.simplified, FormRank.simplified]]);
  if (!forms.has(line.traditional)) forms.set(line.traditional, FormRank.traditional);
  const keys = pinyinKeys(line.pinyin);
  if (keys?.toned !== undefined) forms.set(keys.toned, FormRank.pinyin);
  if (keys) forms.set(keys.toneless, FormRank.tonelessPinyin);
  return forms;
}

export interface Skipped {
  line: string;
  reason: string;
}

export interface Build {
  release: string;
  entryCount: number;
  formCount: number;
  skipped: Skipped[];
  load: string[];
  swap: string[];
}

export function buildSql(lines: readonly string[], statementBytes = STATEMENT_BYTES): Build {
  const release = parseRelease(lines);
  if (release === undefined) throw new Error("The file has no '#! date=' release line.");
  const entries = batch("entry", "(id, homonym, length, senses, line)", statementBytes);
  const forms = batch("form", "(text, id, rank)", statementBytes);
  const homonyms = new Map<string, number>();
  const skipped: Skipped[] = [];
  let entryCount = 0;
  let formCount = 0;

  for (const text of lines) {
    if (text.startsWith("#") || text.trim().length === 0) continue;
    const line = parseLine(text);
    if (!line) {
      skipped.push({ line: text, reason: "not a CC-CEDICT line" });
      continue;
    }
    const senseCount = partsOf(line).senses.length;
    if (senseCount === 0) {
      skipped.push({ line: text, reason: "no definitions" });
      continue;
    }
    const homonym = (homonyms.get(line.simplified) ?? 0) + 1;
    homonyms.set(line.simplified, homonym);
    entryCount += 1;
    entries.add(
      `(${entryCount},${homonym},${[...line.simplified].length},${senseCount},${literal(text.trimEnd())})`,
    );
    for (const [form, rank] of formsOf(line)) {
      formCount += 1;
      forms.add(`(${literal(form)},${entryCount},${rank})`);
    }
  }

  const index = `form_text_${release.replaceAll("-", "")}`;
  const load = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table}_next;`),
    "CREATE TABLE entry_next (id INTEGER PRIMARY KEY, homonym INTEGER NOT NULL, length INTEGER NOT NULL, senses INTEGER NOT NULL, line TEXT NOT NULL);",
    "CREATE TABLE form_next (text TEXT NOT NULL, id INTEGER NOT NULL, rank INTEGER NOT NULL);",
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
