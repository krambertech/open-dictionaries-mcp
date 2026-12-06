import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buildSql } from "../adapters/cedict/src/build.ts";
import { cedictText } from "./record-cedict-fixture.mjs";

export const BUILD_DIR = join(dirname(fileURLToPath(import.meta.url)), "../.wrangler/cedict");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { file: { type: "string" } } });
  const build = buildSql((await cedictText(values.file)).split("\n"));
  mkdirSync(BUILD_DIR, { recursive: true });
  writeFileSync(join(BUILD_DIR, "load.sql"), `${build.load.join("\n")}\n`);
  writeFileSync(join(BUILD_DIR, "swap.sql"), `${build.swap.join("\n")}\n`);
  writeFileSync(
    join(BUILD_DIR, "build.json"),
    `${JSON.stringify({ release: build.release, entryCount: build.entryCount, formCount: build.formCount })}\n`,
  );
  for (const { line, reason } of build.skipped) console.warn(`Skipped (${reason}): ${line}`);
  console.log(
    `CC-CEDICT ${build.release}: ${build.entryCount} entries, ${build.formCount} forms, ${build.skipped.length} skipped -> ${BUILD_DIR}`,
  );
}
