import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { edition, rawLines } from "./build-wiktionary.mjs";

export const FIXTURE_WORDS = {
  fr: {
    words: ["chat", "chats", "manger", "mangeons", "mangé", "avocat", "avocats", "aujourd’hui"],
    otherLanguage: { word: "chat", lang_code: "en" },
  },
  de: {
    words: ["Haus", "Häuser", "Hauses", "Hau", "gehen", "ging", "Kiefer", "Bank", "Bänke", "Seite"],
    otherLanguage: { word: "bank", lang_code: "en" },
  },
  es: {
    words: ["casa", "casas", "casar", "comer", "comí", "banco", "bancos", "gato"],
    otherLanguage: { word: "casa", lang_code: "it" },
  },
};

export function fixturePath(code) {
  return join(
    dirname(fileURLToPath(import.meta.url)),
    `../adapters/wiktionary/fixtures/${code}wiktionary.jsonl`,
  );
}

function wanted(record, code) {
  const { words, otherLanguage } = FIXTURE_WORDS[code];
  if (record.lang_code === code) return words.includes(record.word);
  return record.word === otherLanguage.word && record.lang_code === otherLanguage.lang_code;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: { edition: { type: "string" }, file: { type: "string" } },
  });
  const chosen = edition(values.edition);
  const kept = [];
  for await (const line of await rawLines(chosen.code, values.file)) {
    if (!line.includes('"word": "')) continue;
    if (wanted(JSON.parse(line), chosen.code)) kept.push(line);
  }
  writeFileSync(fixturePath(chosen.code), `${kept.join("\n")}\n`);
  console.log(`${kept.length} records -> ${fixturePath(chosen.code)}`);
}
