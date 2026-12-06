import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { BUILD_DIR } from "./build-wikislownik.mjs";

export const DATABASE = "wikislownik";
export const MAX_SHRINK = 0.05;
export const MIN_ENTRIES = 100_000;

export function checkEntryCount(next, current, minimum = MIN_ENTRIES) {
  if (next < minimum) {
    throw new Error(`The new build has ${next} entries, fewer than ${minimum}. Not loading it.`);
  }
  if (current === undefined) return;
  if (next < current * (1 - MAX_SHRINK)) {
    throw new Error(
      `The new build has ${next} entries, more than ${MAX_SHRINK * 100}% fewer than the ${current} now served. Not loading it.`,
    );
  }
}

export function isFirstLoad(error) {
  return /no such table: entry/.test(
    `${error?.stdout ?? ""}${error?.stderr ?? ""}${error?.message ?? ""}`,
  );
}

function wrangler(target, args, stdio) {
  return execFileSync(
    "pnpm",
    [
      "--filter",
      "@open-dictionaries/worker",
      "exec",
      "wrangler",
      "d1",
      "execute",
      DATABASE,
      target,
      "--yes",
      ...args,
    ],
    { encoding: "utf8", stdio },
  );
}

function currentEntryCount(target) {
  try {
    const output = wrangler(
      target,
      ["--json", "--command", "SELECT count(*) AS n FROM entry"],
      ["ignore", "pipe", "pipe"],
    );
    const count = JSON.parse(output.slice(output.indexOf("[")))[0]?.results?.[0]?.n;
    if (typeof count !== "number") throw new Error(`Could not read the entry count: ${output}`);
    return count;
  } catch (error) {
    if (isFirstLoad(error)) return undefined;
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { remote: { type: "boolean", default: false } } });
  const target = values.remote ? "--remote" : "--local";
  const build = JSON.parse(readFileSync(join(BUILD_DIR, "build.json"), "utf8"));
  checkEntryCount(build.entryCount, currentEntryCount(target));
  wrangler(target, ["--file", join(BUILD_DIR, "load.sql")], "inherit");
  wrangler(target, ["--file", join(BUILD_DIR, "swap.sql")], "inherit");
  console.log(
    `Loaded Wikisłownik ${build.release} (${build.entryCount} entries) into ${target.slice(2)} D1.`,
  );
}
