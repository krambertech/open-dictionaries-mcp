import assert from "node:assert/strict";
import { test } from "node:test";
import { isDirective } from "./no-comments.mjs";

test("a prose comment is not a directive", () => {
  assert.equal(isDirective("// look up the word first"), false);
  assert.equal(isDirective("/** Returns the entry. */"), false);
  assert.equal(isDirective("// TODO: cache this"), false);
});

test("a lint suppression needs a rule and a reason", () => {
  assert.equal(
    isDirective("// oxlint-disable-next-line no-console -- the CLI prints its report"),
    true,
  );
  assert.equal(isDirective("// oxlint-disable-next-line no-console"), false);
  assert.equal(isDirective("// oxlint-disable no-console -- whole file"), false);
});

test("a type suppression needs a reason and only @ts-expect-error counts", () => {
  assert.equal(isDirective("// @ts-expect-error the SDK types omit _meta"), true);
  assert.equal(isDirective("// @ts-expect-error"), false);
  assert.equal(isDirective("// @ts-ignore the SDK types omit _meta"), false);
});

test("reference and pure annotations stay", () => {
  assert.equal(isDirective('/// <reference types="vitest" />'), true);
  assert.equal(isDirective("/* @__PURE__ */"), true);
});
