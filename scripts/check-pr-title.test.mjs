import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidTitle } from "./check-pr-title.mjs";

test("accepts conventional titles with and without a scope", () => {
  assert.ok(isValidTitle("feat(sonaveeb): add word forms tool"));
  assert.ok(isValidTitle("fix: handle empty form search"));
  assert.ok(isValidTitle("refactor(core)!: rename lookup result"));
});

test("rejects titles without a type, with capitals or with a trailing period", () => {
  assert.ok(!isValidTitle("Add word forms tool"));
  assert.ok(!isValidTitle("feat(sonaveeb): Add word forms"));
  assert.ok(!isValidTitle("feat: add word forms."));
  assert.ok(!isValidTitle("feature: add word forms"));
});
