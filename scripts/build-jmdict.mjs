import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { buildSql } from "../adapters/jmdict/src/build.ts";
import { JMDICT_E_URL, KANJIDIC2_URL } from "./record-jmdict-fixture.mjs";

export const BUILD_DIR = join(dirname(fileURLToPath(import.meta.url)), "../.wrangler/jmdict");

async function source(file, url) {
  if (file) {
    const bytes = readFileSync(file);
    return file.endsWith(".gz") ? gunzipSync(bytes) : bytes;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return gunzipSync(Buffer.from(await response.arrayBuffer()));
}

async function lines(file, url) {
  return (await source(file, url)).toString("utf8").split("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: { file: { type: "string" }, "kanjidic-file": { type: "string" } },
  });
  const build = buildSql({
    jmdict: await lines(values.file, JMDICT_E_URL),
    kanjidic2: await lines(values["kanjidic-file"], KANJIDIC2_URL),
  });
  mkdirSync(BUILD_DIR, { recursive: true });
  writeFileSync(join(BUILD_DIR, "load.sql"), `${build.load.join("\n")}\n`);
  writeFileSync(join(BUILD_DIR, "swap.sql"), `${build.swap.join("\n")}\n`);
  writeFileSync(
    join(BUILD_DIR, "build.json"),
    `${JSON.stringify({
      release: build.release,
      entryCount: build.entryCount,
      kanjiRelease: build.kanjiRelease,
      kanjiCount: build.kanjiCount,
    })}\n`,
  );
  console.log(`JMdict_e ${build.release}: ${build.entryCount} entries -> ${BUILD_DIR}`);
  console.log(`KANJIDIC2 ${build.kanjiRelease}: ${build.kanjiCount} kanji -> ${BUILD_DIR}`);
  if (build.skippedKanji.length > 0) {
    console.log(`Skipped kanji that failed the schema: ${build.skippedKanji.join(" ")}`);
  }
}
