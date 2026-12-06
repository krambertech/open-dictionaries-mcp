import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const TYPES = [
  "feat",
  "fix",
  "docs",
  "refactor",
  "test",
  "chore",
  "ci",
  "build",
  "perf",
  "revert",
];
export const SUMMARY_WORDS = 150;
export const BODY_WORDS = 500;

const TITLE = new RegExp(`^(${TYPES.join("|")})(\\([a-z0-9-]+\\))?!?: [a-z0-9].*[^.]$`);
const TEST_PATH = /(?:^|\/)test\/|\.test\.[cm]?[jt]s$/;

export function changesTool(path) {
  return (
    /^(?:packages|adapters|apps)\/[^/]+\/src\/.+\.[cm]?[jt]s$/.test(path) && !TEST_PATH.test(path)
  );
}

export function changesSourceData(path) {
  return /^adapters\/[^/]+\/src\//.test(path) || path === "docs/data-sources.md";
}

function prose(body) {
  return body
    .replaceAll("\r\n", "\n")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^ *(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ *\1[^\n]*$/gm, "");
}

function countWords(text) {
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

function sections(body) {
  const [, ...parts] = `\n${body.replaceAll("\r\n", "\n").replace(/<!--[\s\S]*?-->/g, "")}`.split(
    "\n## ",
  );
  return new Map(
    parts.map((part) => {
      const [name = "", ...rest] = part.split("\n");
      return [name.trim(), rest.join("\n")];
    }),
  );
}

function labelled(text, label) {
  const value =
    new RegExp(`^[\\s>*_-]*${label}[*_]*:[*_]*(.*)$`, "im").exec(text)?.[1]?.trim() ?? "";
  return /[\p{L}\p{N}]/u.test(value) ? value : "";
}

export function checkPullRequest({ title, body, files }) {
  const problems = [];
  const parts = sections(body);
  const text = prose(body);

  if (!TITLE.test(title)) {
    problems.push(
      `the title "${title}" is not type(scope): lower-case summary with no trailing period. Types: ${TYPES.join(", ")}`,
    );
  }

  const summary = countWords(prose(parts.get("Summary") ?? ""));
  if (summary === 0)
    problems.push("there is no ## Summary with text; start from .github/pull_request_template.md");
  else if (summary > SUMMARY_WORDS) {
    problems.push(
      `the Summary is ${summary} words; the maximum is ${SUMMARY_WORDS}. State the outcome and leave the how to the diff`,
    );
  }

  const words = countWords(text);
  if (words > BODY_WORDS) {
    problems.push(
      `the body is ${words} words outside code blocks; the maximum is ${BODY_WORDS}. Cut the story of the work and checks CI already shows`,
    );
  }

  if (files.some(changesTool)) {
    const output = parts.get("Tool output") ?? "";
    if (!/^ *(`{3,}|~{3,})/m.test(output) && !labelled(output, "No output change")) {
      problems.push(
        'the diff changes source code and ## Tool output has no code block; paste a real call from `pnpm try`, or write "No output change: <why>"',
      );
    }
    if (!labelled(parts.get("Verification") ?? "", "Review")) {
      problems.push(
        'the diff changes source code and ## Verification has no "Review: …" line; name the reviewer, rounds and verdict, or why none ran',
      );
    }
  }

  if (files.some(changesSourceData) && countWords(prose(parts.get("Source data") ?? "")) === 0) {
    problems.push(
      "the diff changes what a source shows and ## Source data is empty; name the fields, the publication flags that gate them, and the credit",
    );
  }

  return problems;
}

function changedFiles(local) {
  const list = local
    ? execFileSync("git", ["diff", "--name-only", "-z", "origin/main...HEAD"], { encoding: "utf8" })
    : readFileSync(0, "utf8");
  return list.split("\0").filter(Boolean);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [bodyFile, ...titleWords] = process.argv.slice(2);
  const local = bodyFile !== undefined;
  const problems = checkPullRequest({
    title: local ? titleWords.join(" ") : (process.env.PR_TITLE ?? ""),
    body: local ? readFileSync(bodyFile, "utf8") : (process.env.PR_BODY ?? ""),
    files: changedFiles(local),
  });
  const bot = process.env.PR_AUTHOR_TYPE === "Bot";
  for (const problem of problems) console.error(`${bot ? "warning" : "error"}: ${problem}`);
  process.exitCode = problems.length > 0 && !bot ? 1 : 0;
}
