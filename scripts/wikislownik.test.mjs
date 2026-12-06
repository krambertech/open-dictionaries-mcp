import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { dumpDate, rawLines } from "./build-wikislownik.mjs";
import { checkEntryCount, isFirstLoad, MIN_ENTRIES } from "./load-wikislownik.mjs";

test("reads the dump date from the Kaikki.org index page", () => {
  const html =
    "<p>This dictionary is based on structured data extracted on 2026-11-02 from the plwiktionary dump dated 2026-10-01 using wiktextract</p>";
  assert.equal(dumpDate(html), "2026-10-01");
});

test("keeps every line of the dump when reading starts after a wait", async () => {
  const file = join(mkdtempSync(join(tmpdir(), "wikislownik-")), "raw.jsonl.gz");
  const sent = Array.from({ length: 5000 }, (_, index) => `{"line":${index}}`);
  writeFileSync(file, gzipSync(`${sent.join("\n")}\n`));
  const lines = await rawLines(file);
  await sleep(200);
  const received = [];
  for await (const line of lines) received.push(line);
  assert.deepEqual(received, sent);
});

test("refuses to build when the index page names no dump date", () => {
  assert.throws(() => dumpDate("<p>maintenance</p>"), /does not name the dump date/);
});

test("loads the first build when it is large enough", () => {
  assert.doesNotThrow(() => checkEntryCount(126_183, undefined));
  assert.throws(() => checkEntryCount(MIN_ENTRIES - 1, undefined), /fewer than/);
});

test("refuses a build that would drop more than 5% of the served entries", () => {
  assert.doesNotThrow(() => checkEntryCount(121_000, 126_183));
  assert.throws(() => checkEntryCount(119_000, 126_183), /more than 5% fewer/);
});

test("treats a missing entry table as the first load", () => {
  assert.equal(isFirstLoad({ stderr: "D1_ERROR: no such table: entry" }), true);
  assert.equal(isFirstLoad({ stderr: "Authentication error" }), false);
});
