import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buildSql } from "../adapters/lexin/src/build.ts";

export const SOURCE_URL = "https://sprakresurser.isof.se/lexin/svenska/swe_swe.xml";
export const BUILD_DIR = join(dirname(fileURLToPath(import.meta.url)), "../.wrangler/lexin");

export function releaseFrom(lastModified) {
  const date = new Date(lastModified ?? "");
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${SOURCE_URL} sent no usable Last-Modified header: ${lastModified}`);
  }
  return date.toISOString().slice(0, 10);
}

export async function source(file, release) {
  if (file) {
    return {
      xml: readFileSync(file, "utf8"),
      release: release ?? statSync(file).mtime.toISOString().slice(0, 10),
    };
  }
  const response = await fetch(SOURCE_URL);
  if (!response.ok) throw new Error(`${SOURCE_URL} answered ${response.status}`);
  return {
    xml: await response.text(),
    release: release ?? releaseFrom(response.headers.get("last-modified")),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: { file: { type: "string" }, release: { type: "string" } },
  });
  const { xml, release } = await source(values.file, values.release);
  const build = buildSql(xml, release);
  mkdirSync(BUILD_DIR, { recursive: true });
  writeFileSync(join(BUILD_DIR, "load.sql"), `${build.load.join("\n")}\n`);
  writeFileSync(join(BUILD_DIR, "swap.sql"), `${build.swap.join("\n")}\n`);
  writeFileSync(
    join(BUILD_DIR, "build.json"),
    `${JSON.stringify({ release: build.release, entryCount: build.entryCount, formCount: build.formCount })}\n`,
  );
  for (const { word, reason } of build.skipped) console.warn(`Skipped ${word}: ${reason}`);
  console.log(
    `Lexin ${build.release}: ${build.entryCount} entries, ${build.formCount} forms, ${build.referenceCount} cross-reference articles folded into forms, ${build.skipped.length} skipped -> ${BUILD_DIR}`,
  );
}
