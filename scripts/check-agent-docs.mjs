import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const AGENT_DOCS = [
  "AGENTS.md",
  "CODING_STANDARDS.md",
  "CONTRIBUTING.md",
  "docs/architecture.md",
  ".agents/skills/add-dictionary/SKILL.md",
];
export const LINE_BUDGET = { "AGENTS.md": 80 };
const PNPM_BUILTINS = new Set([
  "install",
  "add",
  "exec",
  "dlx",
  "approve-builds",
  "--filter",
  "-r",
]);

export function linkedPaths(markdown) {
  const paths = [];
  for (const [, target] of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z]+:/i.test(target) || target.startsWith("#")) continue;
    paths.push(target.split("#")[0]);
  }
  return paths;
}

export function pnpmScripts(markdown) {
  return [...markdown.matchAll(/`pnpm ([\w:-]+)[^`]*`/g)].map(([, name]) => name);
}

export function problems(root) {
  const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts;
  const found = [];
  for (const doc of AGENT_DOCS) {
    const path = join(root, doc);
    if (!existsSync(path)) {
      found.push(`${doc} is missing`);
      continue;
    }
    const markdown = readFileSync(path, "utf8");
    for (const target of linkedPaths(markdown)) {
      const resolved = join(dirname(path), target);
      if (!existsSync(resolved))
        found.push(`${doc} links to ${relative(root, resolved)}, which does not exist`);
    }
    for (const name of pnpmScripts(markdown)) {
      if (!(name in scripts) && !PNPM_BUILTINS.has(name))
        found.push(`${doc} names \`pnpm ${name}\`, which is not a root script`);
    }
    const budget = LINE_BUDGET[doc];
    const lines = markdown.split("\n").length;
    if (budget && lines > budget) found.push(`${doc} has ${lines} lines; the budget is ${budget}`);
  }
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const found = problems(root);
  for (const problem of found) console.error(problem);
  process.exitCode = found.length > 0 ? 1 : 0;
}
