import {
  createReadStream,
  mkdirSync,
  openSync,
  writeFileSync,
  writeSync,
  closeSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createGunzip } from "node:zlib";
import { buildSql } from "../adapters/wikislownik/src/build.ts";

export const RAW_URL = "https://kaikki.org/plwiktionary/raw-wiktextract-data.jsonl.gz";
export const INDEX_URL = "https://kaikki.org/plwiktionary/index.html";
export const BUILD_DIR = join(dirname(fileURLToPath(import.meta.url)), "../.wrangler/wikislownik");

export function dumpDate(indexHtml) {
  const match = /dump dated (\d{4}-\d{2}-\d{2})/.exec(indexHtml);
  if (!match) throw new Error(`${INDEX_URL} does not name the dump date.`);
  return match[1];
}

async function release(given) {
  if (given) return given;
  const response = await fetch(INDEX_URL);
  if (!response.ok) throw new Error(`${INDEX_URL} answered ${response.status}`);
  return dumpDate(await response.text());
}

export async function rawLines(file) {
  let stream;
  if (file) {
    stream = createReadStream(file);
  } else {
    const response = await fetch(RAW_URL);
    if (!response.ok || !response.body) throw new Error(`${RAW_URL} answered ${response.status}`);
    stream = Readable.fromWeb(response.body);
  }
  const text = file && !file.endsWith(".gz") ? stream : stream.pipe(createGunzip());
  return createInterface({ input: text, crlfDelay: Number.POSITIVE_INFINITY })[
    Symbol.asyncIterator
  ]();
}

function writeStatements(path, statements) {
  const fd = openSync(path, "w");
  for (const statement of statements) writeSync(fd, `${statement}\n`);
  closeSync(fd);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: { file: { type: "string" }, release: { type: "string" } },
  });
  const build = await buildSql(await rawLines(values.file), await release(values.release));
  mkdirSync(BUILD_DIR, { recursive: true });
  writeStatements(join(BUILD_DIR, "load.sql"), build.load);
  writeStatements(join(BUILD_DIR, "swap.sql"), build.swap);
  writeFileSync(
    join(BUILD_DIR, "build.json"),
    `${JSON.stringify({ release: build.release, entryCount: build.entryCount, formCount: build.formCount })}\n`,
  );
  for (const { word, reason } of build.skipped) console.warn(`Skipped ${word}: ${reason}`);
  console.log(
    `Wikisłownik ${build.release}: ${build.entryCount} entries, ${build.formCount} forms, ${build.skipped.length} skipped -> ${BUILD_DIR}`,
  );
}
