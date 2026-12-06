import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { rawLines } from "./build-wikislownik.mjs";

export const POLISH_WORDS = new Set(["kot", "kota", "być", "czytać", "stary", "pies", "trotuar"]);
export const OTHER_LANGUAGE = { word: "kot", lang_code: "sl" };

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "../adapters/wikislownik/fixtures/plwiktionary.jsonl",
);

function wanted(record) {
  if (record.lang_code === "pl") return POLISH_WORDS.has(record.word);
  return record.word === OTHER_LANGUAGE.word && record.lang_code === OTHER_LANGUAGE.lang_code;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { file: { type: "string" } } });
  const kept = [];
  for await (const line of await rawLines(values.file)) {
    if (!line.includes('"word": "')) continue;
    if (wanted(JSON.parse(line))) kept.push(line);
  }
  writeFileSync(FIXTURE, `${kept.join("\n")}\n`);
  console.log(`${kept.length} records -> ${FIXTURE}`);
}
