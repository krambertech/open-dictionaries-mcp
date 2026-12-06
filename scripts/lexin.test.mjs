import assert from "node:assert/strict";
import { test } from "node:test";
import { releaseFrom } from "./build-lexin.mjs";
import { checkEntryCount, MIN_ENTRIES } from "./load-lexin.mjs";

test("dates a release by the file's Last-Modified header", () => {
  assert.equal(releaseFrom("Thu, 01 Oct 2026 10:58:37 GMT"), "2026-10-01");
});

test("refuses to build when Isof sends no usable Last-Modified header", () => {
  assert.throws(() => releaseFrom(null), /no usable Last-Modified/);
  assert.throws(() => releaseFrom("yesterday"), /no usable Last-Modified/);
});

test("loads the first Lexin build when it is large enough", () => {
  assert.doesNotThrow(() => checkEntryCount(22_791, undefined, MIN_ENTRIES));
  assert.throws(() => checkEntryCount(MIN_ENTRIES - 1, undefined, MIN_ENTRIES), /fewer than/);
});

test("refuses a Lexin build that would drop more than 5% of the served entries", () => {
  assert.throws(() => checkEntryCount(21_000, 22_791, MIN_ENTRIES), /more than 5% fewer/);
});
