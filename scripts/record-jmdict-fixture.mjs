import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

export const JMDICT_E_URL = "https://www.edrdg.org/pub/Nihongo/JMdict_e.gz";
export const KANJIDIC2_URL = "https://www.edrdg.org/kanjidic/kanjidic2.xml.gz";

export const KANJI = {
  日: "common kanji: grade 1, frequency rank 1, name readings",
  生: "the kanji with the most readings",
  鬱: "jōyō kanji with no frequency rank or JLPT level",
  "\u{29EDB}": "rare kanji outside the Basic Multilingual Plane, with no grade",
  "\u795E": "神, grade 3",
  "\uFA19": "神 as a compatibility ideograph, a grade 10 kanji of its own",
};

export const ENTRIES = {
  1358280: "食べる, plain Ichidan verb with a search-only kanji form",
  1343950: "書く, Godan verb",
  1578850: "行く, Godan verb with an irregular past",
  1547720: "来る, Kuru verb",
  1157170: "する, suru verb",
  1512670: "勉強, noun that takes suru",
  1283190: "高い, i-adjective",
  2820690: "いい, yoi/ii adjective",
  1007520: "だるい, reading that is not a reading of the kanji",
  1311530: "紙, homonym of かみ",
  1364440: "神, homonym of かみ",
  1477950: "髪, homonym of かみ",
  1237410: "橋, homonym of はし",
  1476410: "箸, homonym of はし",
  1581610: "端, homonym of はし",
  1162920: "一時, readings limited to some kanji forms",
  1171680: "羽, senses limited to some forms",
  1152510: "悪魔, subject fields and gloss types",
  1597150: "煙草, katakana spelling",
  1467670: "猫舌, literal gloss",
  1004310: "斯う, common word with no frequency band",
  1663390: "国府, less common word with a frequency band, read こう",
};

export function excerpt(xml, seqs) {
  const wanted = new Set(seqs.map(String));
  const start = xml.indexOf("<entry>");
  const header = xml.slice(0, start);
  const entries = xml
    .slice(start)
    .split(/(?<=<\/entry>\n)/)
    .filter((entry) => wanted.has(/<ent_seq>(\d+)<\/ent_seq>/.exec(entry)?.[1] ?? ""));
  const footer = "</JMdict>\n";
  return `${header}${entries.join("")}${footer}`;
}

const SKIP_CODE = /^<q_code qc_type="skip"[^>]*>.*<\/q_code>\n/gm;

export function kanjiExcerpt(xml, literals) {
  const wanted = new Set(literals);
  const start = xml.indexOf("<!-- Entry for Kanji:");
  const header = xml.slice(0, start);
  const characters = xml
    .slice(start)
    .split(/(?<=<\/character>\n)/)
    .filter((block) => wanted.has(/<literal>(.+)<\/literal>/.exec(block)?.[1] ?? ""))
    .map((block) => block.replace(SKIP_CODE, ""));
  return `${header}${characters.join("")}</kanjidic2>\n`;
}

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return gunzipSync(Buffer.from(await response.arrayBuffer())).toString("utf8");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const fixtures = join(dirname(fileURLToPath(import.meta.url)), "../adapters/jmdict/fixtures");
  const xml = await download(JMDICT_E_URL);
  writeFileSync(join(fixtures, "JMdict_e.xml"), excerpt(xml, Object.keys(ENTRIES)));
  console.log(`${Object.keys(ENTRIES).length} entries <- ${JMDICT_E_URL}`);
  const kanjidic = await download(KANJIDIC2_URL);
  writeFileSync(join(fixtures, "kanjidic2.xml"), kanjiExcerpt(kanjidic, Object.keys(KANJI)));
  console.log(`${Object.keys(KANJI).length} kanji <- ${KANJIDIC2_URL}`);
}
