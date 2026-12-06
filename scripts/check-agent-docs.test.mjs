import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { AGENT_DOCS, linkedPaths, pnpmScripts, problems } from "./check-agent-docs.mjs";

function repo(files) {
  const root = mkdtempSync(join(tmpdir(), "agent-docs-"));
  mkdirSync(join(root, "docs"));
  mkdirSync(join(root, ".agents/skills/add-dictionary"), { recursive: true });
  writeFileSync(join(root, "package.json"), JSON.stringify({ scripts: { verify: "", test: "" } }));
  for (const doc of AGENT_DOCS) writeFileSync(join(root, doc), files[doc] ?? "");
  for (const [path, content] of Object.entries(files)) writeFileSync(join(root, path), content);
  return root;
}

test("reads relative links and skips URLs and anchors", () => {
  assert.deepEqual(linkedPaths("[a](docs/x.md#y) [b](https://x.dev) [c](#here)"), ["docs/x.md"]);
});

test("reads pnpm scripts named in code spans", () => {
  assert.deepEqual(pnpmScripts("Run `pnpm verify` then `pnpm test --watch`."), ["verify", "test"]);
});

test("passes when links and scripts exist", () => {
  assert.deepEqual(
    problems(repo({ "AGENTS.md": "Run `pnpm verify`. See [x](docs/architecture.md)." })),
    [],
  );
});

test("reports a broken link, an unknown script and a doc over budget", () => {
  const root = repo({ "AGENTS.md": `See [gone](gone.md). Run \`pnpm ship\`.${"\n".repeat(90)}` });
  assert.deepEqual(problems(root), [
    "AGENTS.md links to gone.md, which does not exist",
    "AGENTS.md names `pnpm ship`, which is not a root script",
    "AGENTS.md has 91 lines; the budget is 80",
  ]);
});
