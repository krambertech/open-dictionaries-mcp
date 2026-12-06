import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { buildSql } from "../adapters/jmdict/src/build.ts";
import { JMDICT_E_URL } from "./record-jmdict-fixture.mjs";

export const BUILD_DIR = join(dirname(fileURLToPath(import.meta.url)), "../.wrangler/jmdict");

async function source(file) {
  if (file) {
    const bytes = readFileSync(file);
    return file.endsWith(".gz") ? gunzipSync(bytes) : bytes;
  }
  const response = await fetch(JMDICT_E_URL);
  if (!response.ok) throw new Error(`${JMDICT_E_URL} answered ${response.status}`);
  return gunzipSync(Buffer.from(await response.arrayBuffer()));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { file: { type: "string" } } });
  const xml = (await source(values.file)).toString("utf8");
  const build = buildSql(xml.split("\n"));
  mkdirSync(BUILD_DIR, { recursive: true });
  writeFileSync(join(BUILD_DIR, "load.sql"), `${build.load.join("\n")}\n`);
  writeFileSync(join(BUILD_DIR, "swap.sql"), `${build.swap.join("\n")}\n`);
  writeFileSync(
    join(BUILD_DIR, "build.json"),
    `${JSON.stringify({ release: build.release, entryCount: build.entryCount })}\n`,
  );
  console.log(`JMdict_e ${build.release}: ${build.entryCount} entries -> ${BUILD_DIR}`);
}
