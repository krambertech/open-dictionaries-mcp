import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { source } from "./build-lexin.mjs";

export const HEADWORDS = new Set([
  "hus",
  "sjukhus",
  "springer",
  "går",
  "fil",
  "absolut",
  "relativ",
  "absolutism",
  "acne",
  "akne",
  "AD",
  "Arbetsdomstolen",
  "art director",
  "aktiebolag",
  "bolag",
  "ack",
  "adoption",
  "bra",
  "god",
  "abdikerar",
  "accentuerar",
  "abbot",
  "glad",
  "hr",
  "herr",
  "budkavel",
  "budkavle",
  "karakteristisk",
]);

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "../adapters/lexin/fixtures/swe_swe.xml",
);
const ARTICLE = /^ *<Article\b[\s\S]*?<\/Article>$/gm;

function headword(article) {
  return (/<Lemma\b[^>]*\sValue="([^"]*)"/.exec(article)?.[1] ?? "").replaceAll("|", "");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { file: { type: "string" } } });
  const { xml } = await source(values.file);
  const opening = xml.slice(0, xml.indexOf("\n"));
  const kept = [...xml.matchAll(ARTICLE)]
    .map(([article]) => article)
    .filter((article) => HEADWORDS.has(headword(article)));
  writeFileSync(FIXTURE, `${[opening, ...kept, "</Dictionary>"].join("\n")}\n`);
  console.log(`${kept.length} articles -> ${FIXTURE}`);
}
