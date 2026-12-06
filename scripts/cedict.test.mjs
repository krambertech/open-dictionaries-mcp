import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { checkEntryCount, isFirstLoad, MIN_ENTRIES } from "./load-cedict.mjs";
import { excerpt } from "./record-cedict-fixture.mjs";

test("loads the first build when it is large enough", () => {
  assert.doesNotThrow(() => checkEntryCount(125_552, undefined));
  assert.throws(() => checkEntryCount(MIN_ENTRIES - 1, undefined), /fewer than/);
});

test("refuses a build that would drop more than 5% of the served entries", () => {
  assert.doesNotThrow(() => checkEntryCount(120_000, 125_552));
  assert.throws(() => checkEntryCount(119_000, 125_552), /more than 5% fewer/);
});

test("treats only a missing entry table as the first load", () => {
  assert.equal(isFirstLoad({ stderr: "D1_ERROR: no such table: entry: SQLITE_ERROR" }), true);
  assert.equal(isFirstLoad({ message: "Authentication error [code: 10000]" }), false);
});

test("the load script can import the build script while given --remote", () => {
  const script = `await import(${JSON.stringify(new URL("./load-cedict.mjs", import.meta.url).href)})`;
  assert.doesNotThrow(() =>
    execFileSync(process.execPath, ["--input-type=module", "-e", script, "--", "--remote"], {
      stdio: "pipe",
    }),
  );
});

test("keeps the header and every line of the wanted words, unchanged", () => {
  const text = [
    "# CC-CEDICT",
    "#! date=2026-12-06T07:40:29Z",
    "好 好 [hao3] /good/",
    "好 好 [hao4] /to be fond of/",
    "好人 好人 [hao3 ren2] /good person/",
    "學 学 [xue2] /to learn/",
    "",
  ].join("\n");
  assert.equal(
    excerpt(text, ["好 好"]),
    "# CC-CEDICT\n#! date=2026-12-06T07:40:29Z\n好 好 [hao3] /good/\n好 好 [hao4] /to be fond of/\n",
  );
});
