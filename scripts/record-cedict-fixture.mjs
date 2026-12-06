import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";

export const CEDICT_URL =
  "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz";
export const USER_AGENT =
  "open-dictionaries-mcp (+https://github.com/krambertech/open-dictionaries-mcp)";

export const WORDS = {
  "學 学": "simplified and traditional forms differ",
  "學習 学习": "two-syllable word, found by pinyin with and without tones",
  "你好 你好": "same simplified and traditional form",
  "好 好": "character with two readings",
  "行 行": "character with three readings",
  "長 长": "character with two readings that differ in simplified and traditional",
  "王 王": "surname and common noun on separate lines",
  "后 后": "simplified form shared with 後",
  "後 后": "traditional form that simplifies to 后",
  "著 着": "traditional form that is also a simplified form, of 著 著",
  "著 著": "simplified form 著, which is also the traditional form of 着",
  "媽媽 妈妈": "neutral tone and a classifier list",
  "地 地": "classifier after the last sense",
  "女兒 女儿": "ü written as u:",
  "綠 绿": "ü written as u: with a variant reading",
  "花兒 花儿": "erhua syllable r5",
  "北京 北京": "proper noun with capitalised pinyin",
  "嗯 嗯": "interjection with a neutral-tone reading",
  "T恤 T恤": "headword with Latin letters",
  "中聽 中听": "Taiwan pronunciation in its own slot",
  "下頦 下颏": "Taiwan pronunciation written without a space",
};

export function excerpt(text, pairs) {
  const wanted = new Set(pairs);
  const lines = text.split("\n");
  const header = lines.filter((line) => line.startsWith("#"));
  const entries = lines.filter((line) => wanted.has(line.split(" ", 2).join(" ")));
  return `${[...header, ...entries].join("\n")}\n`;
}

export async function cedictText(file) {
  if (file) {
    const bytes = readFileSync(file);
    return (file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString("utf8");
  }
  const response = await fetch(CEDICT_URL, { headers: { "user-agent": USER_AGENT } });
  if (!response.ok) throw new Error(`${CEDICT_URL} answered ${response.status}`);
  return gunzipSync(Buffer.from(await response.arrayBuffer())).toString("utf8");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { file: { type: "string" } } });
  const target = join(
    dirname(fileURLToPath(import.meta.url)),
    "../adapters/cedict/fixtures/cedict_ts.u8",
  );
  writeFileSync(target, excerpt(await cedictText(values.file), Object.keys(WORDS)));
  console.log(`${Object.keys(WORDS).length} words -> ${target}`);
}
