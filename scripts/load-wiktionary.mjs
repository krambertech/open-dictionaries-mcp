import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buildDir, edition } from "./build-wiktionary.mjs";

export const MAX_SHRINK = 0.05;

export function database(code) {
  return `wiktionary-${code}`;
}

export function checkEntryCount(next, current, minimum) {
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

function wrangler(name, target, args, stdio) {
  return execFileSync(
    "pnpm",
    [
      "--filter",
      "@open-dictionaries/worker",
      "exec",
      "wrangler",
      "d1",
      "execute",
      name,
      target,
      "--yes",
      ...args,
    ],
    { encoding: "utf8", stdio },
  );
}

function currentEntryCount(name, target) {
  try {
    const output = wrangler(
      name,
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
  const { values } = parseArgs({
    options: {
      edition: { type: "string" },
      remote: { type: "boolean", default: false },
    },
  });
  const chosen = edition(values.edition);
  const dir = buildDir(chosen.code);
  const name = database(chosen.code);
  const target = values.remote ? "--remote" : "--local";
  const build = JSON.parse(readFileSync(join(dir, "build.json"), "utf8"));
  if (build.edition !== chosen.code) {
    throw new Error(`${dir} holds a ${build.edition} build, not ${chosen.code}.`);
  }
  checkEntryCount(build.entryCount, currentEntryCount(name, target), chosen.minEntries);
  for (const file of build.loadFiles) {
    wrangler(name, target, ["--file", join(dir, file)], "inherit");
  }
  wrangler(name, target, ["--file", join(dir, "swap.sql")], "inherit");
  console.log(
    `Loaded ${chosen.name} ${build.release} (${build.entryCount} entries) into ${target.slice(2)} D1 ${name}.`,
  );
}
