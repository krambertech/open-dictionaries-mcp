import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPullRequest } from "./check-pr.mjs";

const TITLE = "feat(sonaveeb): add word forms tool";
const SOURCE = ["adapters/sonaveeb/src/normalize.ts"];

function body(sections) {
  return Object.entries(sections)
    .map(([name, content]) => `## ${name}\n\n${content}`)
    .join("\n\n");
}

const complete = body({
  Summary: "Learners can ask for every form of a word.",
  "Tool output": "```\n## maja\n```",
  "Source data": "Shows paradigm forms that are public.",
  Verification: "Contract test passed.\n\nReview: one agent round, PASS.",
});

test("accepts a complete description for a source change", () => {
  assert.deepEqual(checkPullRequest({ title: TITLE, body: complete, files: SOURCE }), []);
});

test("accepts conventional titles and rejects others", () => {
  const docs = body({ Summary: "Fixes a link." });
  assert.deepEqual(
    checkPullRequest({ title: "fix: handle empty search", body: docs, files: [] }),
    [],
  );
  for (const title of ["Add forms", "feat: Add forms", "feat: add forms.", "feature: add forms"]) {
    assert.equal(checkPullRequest({ title, body: docs, files: [] }).length, 1, title);
  }
});

test("ignores the template's comments when looking for a summary", () => {
  const empty = "## Summary\n\n<!-- What changes. -->\n";
  assert.match(checkPullRequest({ title: TITLE, body: empty, files: [] })[0], /no ## Summary/);
});

test("asks for tool output, a review line and source data when an adapter changes", () => {
  const problems = checkPullRequest({
    title: TITLE,
    body: body({ Summary: "Adds forms." }),
    files: SOURCE,
  });
  assert.equal(problems.length, 3);
  assert.match(problems[0], /Tool output/);
  assert.match(problems[1], /Review/);
  assert.match(problems[2], /Source data/);
});

test("accepts a stated reason instead of tool output", () => {
  const refactor = body({
    Summary: "Renames a helper.",
    "Tool output": "No output change: the rename is internal.",
    Verification: "Review: self-review, no findings.",
  });
  assert.deepEqual(
    checkPullRequest({
      title: "refactor(core): rename helper",
      body: refactor,
      files: ["packages/core/src/render.ts"],
    }),
    [],
  );
});

test("does not ask for tool output when only tests or docs change", () => {
  const files = ["adapters/sonaveeb/test/sonaveeb.test.ts", "README.md"];
  assert.deepEqual(
    checkPullRequest({ title: "test: cover vist", body: body({ Summary: "Covers vist." }), files }),
    [],
  );
});

test("limits the summary and the body", () => {
  const long = "word ".repeat(160);
  const problems = checkPullRequest({
    title: TITLE,
    body: body({ Summary: long, Notes: long.repeat(3) }),
    files: [],
  });
  assert.match(problems[0], /Summary is 160 words/);
  assert.match(problems[1], /body is \d+ words outside code blocks; the maximum is 500/);
});
