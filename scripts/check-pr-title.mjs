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
const PATTERN = new RegExp(`^(${TYPES.join("|")})(\\([a-z0-9-]+\\))?!?: [a-z0-9].*[^.]$`);

export function isValidTitle(title) {
  return PATTERN.test(title);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const title = process.argv[2] ?? process.env.PR_TITLE ?? "";
  if (!isValidTitle(title)) {
    console.error(
      `"${title}" is not a conventional commit title: type(scope): lower-case summary, no trailing period.`,
    );
    console.error(
      `Types: ${TYPES.join(", ")}. Scope is a package or dictionary, such as core, sonaveeb or worker.`,
    );
    process.exitCode = 1;
  }
}
