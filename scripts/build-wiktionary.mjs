import {
  closeSync,
  createReadStream,
  mkdirSync,
  openSync,
  readdirSync,
  rmSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createGunzip } from "node:zlib";
import { SWAP, writeSql } from "../adapters/wiktionary/src/build.ts";
import { EDITIONS, isEditionCode } from "../adapters/wiktionary/src/editions.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const LOAD_PART_BYTES = 200_000_000;
const LOAD_PART = /^load-\d+\.sql$/;

export function edition(code) {
  if (!code || !isEditionCode(code)) {
    throw new Error(`Pass --edition with one of: ${Object.keys(EDITIONS).join(", ")}.`);
  }
  return EDITIONS[code];
}

export function rawUrl(code) {
  return `https://kaikki.org/${code}wiktionary/raw-wiktextract-data.jsonl.gz`;
}

export function indexUrl(code) {
  return `https://kaikki.org/${code}wiktionary/index.html`;
}

export function buildDir(code) {
  return join(ROOT, `.wrangler/wiktionary-${code}`);
}

export function dumpDate(indexHtml, code) {
  const match = new RegExp(`${code}wiktionary dump dated (\\d{4}-\\d{2}-\\d{2})`).exec(indexHtml);
  if (!match) throw new Error(`${indexUrl(code)} does not name the dump date.`);
  return match[1];
}

export function loadPartWriter(dir, maxBytes = LOAD_PART_BYTES) {
  for (const file of readdirSync(dir)) {
    if (LOAD_PART.test(file)) rmSync(join(dir, file));
  }
  const files = [];
  let descriptor;
  let written = 0;
  return {
    write(statement) {
      const line = Buffer.from(`${statement}\n`);
      if (descriptor === undefined || (written > 0 && written + line.length > maxBytes)) {
        if (descriptor !== undefined) closeSync(descriptor);
        files.push(`load-${files.length + 1}.sql`);
        descriptor = openSync(join(dir, files.at(-1)), "w");
        written = 0;
      }
      writeSync(descriptor, line);
      written += line.length;
    },
    close() {
      if (descriptor !== undefined) closeSync(descriptor);
      return files;
    },
  };
}

async function release(code, given) {
  if (given) return given;
  const response = await fetch(indexUrl(code));
  if (!response.ok) throw new Error(`${indexUrl(code)} answered ${response.status}`);
  return dumpDate(await response.text(), code);
}

export async function* splitLines(chunks) {
  const decoder = new TextDecoder();
  let rest = "";
  for await (const chunk of chunks) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
    rest = lines.pop() ?? "";
    yield* lines;
  }
  rest += decoder.decode();
  if (rest.length > 0) yield rest;
}

export async function rawLines(code, file) {
  let stream;
  if (file) {
    stream = createReadStream(file);
  } else {
    const response = await fetch(rawUrl(code));
    if (!response.ok || !response.body) {
      throw new Error(`${rawUrl(code)} answered ${response.status}`);
    }
    stream = Readable.fromWeb(response.body);
  }
  return splitLines(file && !file.endsWith(".gz") ? stream : stream.pipe(createGunzip()));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      edition: { type: "string" },
      file: { type: "string" },
      release: { type: "string" },
    },
  });
  const chosen = edition(values.edition);
  const dir = buildDir(chosen.code);
  mkdirSync(dir, { recursive: true });
  const load = loadPartWriter(dir);
  const stats = await writeSql(
    await rawLines(chosen.code, values.file),
    await release(chosen.code, values.release),
    chosen,
    (statement) => load.write(statement),
  );
  const loadFiles = load.close();
  writeFileSync(join(dir, "swap.sql"), `${SWAP.join("\n")}\n`);
  writeFileSync(
    join(dir, "build.json"),
    `${JSON.stringify({
      edition: chosen.code,
      release: stats.release,
      entryCount: stats.entryCount,
      formCount: stats.formCount,
      formOfCount: stats.formOfCount,
      loadFiles,
    })}\n`,
  );
  for (const { word, reason } of stats.skipped) console.warn(`Skipped ${word}: ${reason}`);
  console.log(
    `${chosen.name} ${stats.release}: ${stats.entryCount} entries, ${stats.formCount} forms (${stats.formOfCount} from form-of pages), ${stats.trimmed.length} entries with examples cut to fit, ${stats.skipped.length} skipped -> ${dir}`,
  );
}
