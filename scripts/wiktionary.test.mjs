import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { dumpDate, edition, loadPartWriter, rawLines, splitLines } from "./build-wiktionary.mjs";
import { checkEntryCount, database, isFirstLoad } from "./load-wiktionary.mjs";

test("reads the dump date of the edition from the Kaikki.org index page", () => {
  const html =
    "<p>This dictionary is based on structured data extracted on 2026-11-02 from the eswiktionary dump dated 2026-11-01 using wiktextract</p>";
  assert.equal(dumpDate(html, "es"), "2026-11-01");
  assert.throws(() => dumpDate(html, "fr"), /does not name the dump date/);
});

test("refuses an edition it does not serve", () => {
  assert.equal(edition("fr").name, "Wiktionnaire");
  assert.throws(() => edition("pl"), /Pass --edition with one of: fr, de, es/);
  assert.throws(() => edition(undefined), /Pass --edition/);
});

test("loads each edition into its own database", () => {
  assert.deepEqual(["fr", "de", "es"].map(database), [
    "wiktionary-fr",
    "wiktionary-de",
    "wiktionary-es",
  ]);
});

test("loads the first build when it reaches the edition's minimum", () => {
  assert.doesNotThrow(() => checkEntryCount(147_694, undefined, edition("es").minEntries));
  assert.throws(() => checkEntryCount(99_999, undefined, edition("es").minEntries), /fewer than/);
});

test("refuses a build that would drop more than 5% of the served entries", () => {
  assert.doesNotThrow(() => checkEntryCount(141_000, 147_694, 100_000));
  assert.throws(() => checkEntryCount(140_000, 147_694, 100_000), /more than 5% fewer/);
});

test("treats a missing entry table as the first load", () => {
  assert.equal(isFirstLoad({ stderr: "D1_ERROR: no such table: entry" }), true);
  assert.equal(isFirstLoad({ stderr: "Authentication error" }), false);
});

test("splits the dump on newlines only, keeping paragraph separators inside a record", async () => {
  const encoder = new TextEncoder();
  const record = '{"word": "Zahnarzt", "text": "a\u2029b"}';
  const chunks = [encoder.encode(`${record}\n{"wo`), encoder.encode('rd": "chat"}\n')];
  const lines = [];
  for await (const line of splitLines(chunks)) lines.push(line);

  assert.deepEqual(lines, [record, '{"word": "chat"}']);
  assert.equal(JSON.parse(lines[0]).text, "a\u2029b");
});

test("splits the load into files of whole statements under the part size", () => {
  const dir = mkdtempSync(join(tmpdir(), "wiktionary-"));
  try {
    writeFileSync(join(dir, "load-9.sql"), "stale\n");
    const writer = loadPartWriter(dir, 21);
    for (const statement of ["SELECT 1;", "SELECT 22;", "SELECT 333;", "SELECT 4444444444444;"]) {
      writer.write(statement);
    }
    const files = writer.close();
    assert.deepEqual(files, ["load-1.sql", "load-2.sql", "load-3.sql"]);
    assert.deepEqual(readdirSync(dir).toSorted(), files);
    assert.deepEqual(
      files.map((file) => readFileSync(join(dir, file), "utf8")),
      ["SELECT 1;\nSELECT 22;\n", "SELECT 333;\n", "SELECT 4444444444444;\n"],
    );
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("keeps every line of the dump when reading starts after a wait", async () => {
  const dir = mkdtempSync(join(tmpdir(), "wiktionary-"));
  try {
    const file = join(dir, "raw.jsonl.gz");
    const sent = Array.from({ length: 5000 }, (_, index) => `{"line":${index}}`);
    writeFileSync(file, gzipSync(`${sent.join("\n")}\n`));
    const lines = await rawLines("es", file);
    await sleep(200);
    const received = [];
    for await (const line of lines) received.push(line);
    assert.deepEqual(received, sent);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
