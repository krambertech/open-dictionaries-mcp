import type { Edition } from "./editions.ts";
import { mergeLabels, TRANSLATION_LANGUAGES, withoutFormOf } from "./labels.ts";
import { RawRecord, type RawSense, StoredEntry } from "./schemas.ts";

export const TABLES = ["entry", "form", "meta"] as const;
export const STATEMENT_BYTES = 30_000;
export const MAX_ROW_BYTES = 90_000;
export const HEADWORD_LABEL = "";
export const UNNAMED_FORM_LABEL = "a form";
export const EXAMPLE_CAPS = [3, 1, 0] as const;
const encoder = new TextEncoder();

export const SWAP = [
  ...TABLES.map((table) => `DROP TABLE IF EXISTS ${table};`),
  ...TABLES.map((table) => `ALTER TABLE ${table}_next RENAME TO ${table};`),
];

function literal(value: string | number): string {
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

function compactJson(entry: StoredEntry): string {
  return JSON.stringify(entry, (_key, value: unknown) =>
    (Array.isArray(value) && value.length === 0) || value === null ? undefined : value,
  );
}

export interface Skipped {
  word: string;
  reason: string;
}

function isFormOf(sense: RawSense): boolean {
  return sense.form_of.length > 0;
}

function glossed(record: RawRecord): RawSense[] {
  return record.senses.filter((sense) => sense.glosses.length > 0);
}

function editionRecord(line: string, code: string): RawRecord | Skipped | undefined {
  if (!line.includes(`"${code}"`)) return undefined;
  const json: unknown = JSON.parse(line);
  if (typeof json !== "object" || json === null || !("lang_code" in json)) return undefined;
  if (json.lang_code !== code) return undefined;
  const parsed = RawRecord.safeParse(json);
  if (!parsed.success) {
    const word = "word" in json && typeof json.word === "string" ? json.word : "(no word)";
    return { word, reason: parsed.error.issues.map((issue) => issue.path.join(".")).join(", ") };
  }
  return glossed(parsed.data).length > 0 ? parsed.data : undefined;
}

const LETTERS = "abcdefghijklmnopqrstuvwxyz";

function subSenseMark(position: number): string {
  return LETTERS[position - 1] ?? `.${position}`;
}

function startsWith(glosses: readonly string[], parent: readonly string[] | undefined): boolean {
  return (
    parent !== undefined &&
    parent.length > 0 &&
    parent.every((gloss, position) => glosses[position] === gloss)
  );
}

function withoutParentGlosses(senses: readonly RawSense[]): RawSense[] {
  const lastAtDepth: (readonly string[])[] = [];
  return senses.map((sense) => {
    const depth = sense.glosses.length;
    const parent = lastAtDepth[depth - 1];
    if (depth > 0) lastAtDepth[depth] = sense.glosses;
    if (depth < 2 || !startsWith(sense.glosses, parent)) return sense;
    return { ...sense, glosses: sense.glosses.slice(parent?.length) };
  });
}

function numbered(senses: readonly RawSense[]): RawSense[] {
  if (senses.some((sense) => sense.sense_index !== undefined)) return [...senses];
  let top = 0;
  let sub = 0;
  return senses.map((sense) => {
    if (sense.glosses.length <= 1 || top === 0) {
      top += 1;
      sub = 0;
      return { ...sense, sense_index: String(top) };
    }
    sub += 1;
    return { ...sense, sense_index: `${top}${subSenseMark(sub)}` };
  });
}

function numberSenses(senses: readonly RawSense[]): RawSense[] {
  return withoutParentGlosses(numbered(senses));
}

function toStored(record: RawRecord, exampleCap: number): StoredEntry {
  return StoredEntry.parse({
    ...record,
    senses: glossed({ ...record, senses: numberSenses(record.senses) }).map((sense) => ({
      ...sense,
      tags: withoutFormOf(sense.tags),
      examples: sense.examples.slice(0, exampleCap),
    })),
    tags: withoutFormOf(record.tags),
    translations: record.translations.filter(
      (translation) =>
        TRANSLATION_LANGUAGES.includes(translation.lang_code) &&
        translation.sense_index !== undefined,
    ),
    synonyms: record.synonyms.filter((synonym) => synonym.sense_index !== undefined),
  });
}

function fitsOneStatement(row: string): boolean {
  return encoder.encode(row).length <= MAX_ROW_BYTES;
}

function batch(table: string, columns: string, statementBytes: number, emit: Emit) {
  let values: string[] = [];
  let size = 0;

  function flush(): void {
    if (values.length > 0) emit(`INSERT INTO ${table}_next ${columns} VALUES ${values.join(",")};`);
    values = [];
    size = 0;
  }

  function add(row: string): void {
    const rowBytes = encoder.encode(row).length;
    if (values.length > 0 && size + rowBytes > statementBytes) flush();
    values.push(row);
    size += rowBytes;
  }

  return { add, flush };
}

function tableForms(record: RawRecord, edition: Edition): Map<string, string> {
  const tagSets = new Map<string, string[][]>();
  for (const form of record.forms) {
    if (form.tags.some((tag) => edition.formsLeftOut.has(tag))) continue;
    for (const { text, tags } of edition.readForm(form)) {
      if (text === record.word) continue;
      tagSets.set(text, [...(tagSets.get(text) ?? []), tags]);
    }
  }
  return new Map(
    [...tagSets]
      .map(([text, sets]): [string, string] => [text, mergeLabels(sets)])
      .filter(([, label]) => label.length > 0),
  );
}

interface FormOf {
  text: string;
  target: string;
  pos: string;
  tagSets: string[][];
}

function formsOf(record: RawRecord): FormOf[] {
  const byTarget = new Map<string, string[][]>();
  for (const sense of glossed(record)) {
    for (const { word } of sense.form_of) {
      byTarget.set(word, [...(byTarget.get(word) ?? []), withoutFormOf(sense.tags)]);
    }
  }
  return [...byTarget].map(([target, tagSets]) => ({
    text: record.word,
    target,
    pos: record.pos,
    tagSets,
  }));
}

export interface BuildStats {
  release: string;
  entryCount: number;
  formCount: number;
  formOfCount: number;
  skipped: Skipped[];
  trimmed: string[];
}

export interface Build extends BuildStats {
  load: string[];
  swap: string[];
}

export type Emit = (statement: string) => void;

function key(...parts: (string | number)[]): string {
  return parts.join("\u0000");
}

export async function writeSql(
  lines: Iterable<string> | AsyncIterable<string>,
  release: string,
  edition: Edition,
  emit: Emit,
  statementBytes = STATEMENT_BYTES,
): Promise<BuildStats> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(release)) {
    throw new Error(`The release "${release}" is not a YYYY-MM-DD date.`);
  }
  for (const table of TABLES) emit(`DROP TABLE IF EXISTS ${table}_next;`);
  emit(
    "CREATE TABLE entry_next (id INTEGER PRIMARY KEY, homonym INTEGER NOT NULL, body TEXT NOT NULL);",
  );
  emit("CREATE TABLE form_next (text TEXT NOT NULL, id INTEGER NOT NULL, label TEXT NOT NULL);");
  emit("CREATE TABLE meta_next (key TEXT PRIMARY KEY, value TEXT NOT NULL);");
  emit(`INSERT INTO meta_next (key, value) VALUES ('release', ${literal(release)});`);

  const entries = batch("entry", "(id, homonym, body)", statementBytes, emit);
  const forms = batch("form", "(text, id, label)", statementBytes, emit);
  const homonyms = new Map<string, number>();
  const idsByWordAndPos = new Map<string, number[]>();
  const idsByWord = new Map<string, number[]>();
  const formRows = new Set<string>();
  const pending: FormOf[] = [];
  const skipped: Skipped[] = [];
  const trimmed: string[] = [];
  let entryCount = 0;
  let formCount = 0;

  function addForm(text: string, id: number, label: string): void {
    formRows.add(key(id, text));
    formCount += 1;
    forms.add(`(${literal(text)},${id},${literal(label)})`);
  }

  for await (const line of lines) {
    const record = editionRecord(line, edition.code);
    if (!record) continue;
    if ("reason" in record) {
      skipped.push(record);
      continue;
    }
    if (glossed(record).every(isFormOf)) {
      pending.push(...formsOf(record));
      continue;
    }
    const id = entryCount + 1;
    const homonym = (homonyms.get(record.word) ?? 0) + 1;
    const rowWith = (cap: number) =>
      `(${id},${homonym},${literal(compactJson(toStored(record, cap)))})`;
    const row = [Number.POSITIVE_INFINITY, ...EXAMPLE_CAPS].map(rowWith).find(fitsOneStatement);
    if (row === undefined) {
      skipped.push({ word: record.word, reason: "too large for one D1 statement" });
      continue;
    }
    if (row !== rowWith(Number.POSITIVE_INFINITY)) trimmed.push(record.word);
    entries.add(row);
    entryCount = id;
    homonyms.set(record.word, homonym);
    const wordAndPos = key(record.word, record.pos);
    idsByWordAndPos.set(wordAndPos, [...(idsByWordAndPos.get(wordAndPos) ?? []), id]);
    idsByWord.set(record.word, [...(idsByWord.get(record.word) ?? []), id]);
    addForm(record.word, id, HEADWORD_LABEL);
    for (const [text, label] of tableForms(record, edition)) addForm(text, id, label);
  }

  const folded = new Map<string, { text: string; id: number; tagSets: string[][] }>();
  for (const formOf of pending) {
    const ids =
      idsByWordAndPos.get(key(formOf.target, formOf.pos)) ?? idsByWord.get(formOf.target) ?? [];
    if (ids.some((id) => formRows.has(key(id, formOf.text)))) continue;
    for (const id of ids) {
      const rowKey = key(id, formOf.text);
      const row = folded.get(rowKey) ?? { text: formOf.text, id, tagSets: [] };
      row.tagSets.push(...formOf.tagSets);
      folded.set(rowKey, row);
    }
  }
  for (const { text, id, tagSets } of folded.values()) {
    addForm(text, id, mergeLabels(tagSets) || UNNAMED_FORM_LABEL);
  }

  entries.flush();
  forms.flush();
  const index = `form_text_${release.replaceAll("-", "")}_${crypto.randomUUID().slice(0, 8)}`;
  emit(`CREATE INDEX ${index} ON form_next (text);`);
  return { release, entryCount, formCount, formOfCount: folded.size, skipped, trimmed };
}

export async function buildSql(
  lines: Iterable<string> | AsyncIterable<string>,
  release: string,
  edition: Edition,
  statementBytes = STATEMENT_BYTES,
): Promise<Build> {
  const load: string[] = [];
  const stats = await writeSql(
    lines,
    release,
    edition,
    (statement) => load.push(statement),
    statementBytes,
  );
  return { ...stats, load, swap: SWAP };
}
