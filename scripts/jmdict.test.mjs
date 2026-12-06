import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { checkEntryCount, checkKanjiCount, isFirstLoad } from "./load-jmdict.mjs";
import { excerpt, kanjiExcerpt } from "./record-jmdict-fixture.mjs";

test("loads a build that is the same size or larger than the one served", () => {
  assert.doesNotThrow(() => checkEntryCount(219_396, 219_396));
  assert.doesNotThrow(() => checkEntryCount(220_000, 219_396));
});

test("loads the first build when nothing is served yet", () => {
  assert.doesNotThrow(() => checkEntryCount(219_396, undefined));
});

test("refuses a build smaller than the floor, even as a first load", () => {
  assert.throws(() => checkEntryCount(0, undefined), /fewer than 150000/);
});

test("treats only a missing entry or kanji table as a first load", () => {
  assert.equal(isFirstLoad({ stderr: "D1_ERROR: no such table: entry: SQLITE_ERROR" }), true);
  assert.equal(isFirstLoad({ stderr: "D1_ERROR: no such table: kanji: SQLITE_ERROR" }), true);
  assert.equal(isFirstLoad({ stderr: "D1_ERROR: no such table: kanji_next: SQLITE_ERROR" }), false);
  assert.equal(isFirstLoad({ message: "Authentication error [code: 10000]" }), false);
});

test("the load script can import the build script while given --remote", () => {
  const script = `await import(${JSON.stringify(new URL("./load-jmdict.mjs", import.meta.url).href)})`;
  assert.doesNotThrow(() =>
    execFileSync(process.execPath, ["--input-type=module", "-e", script, "--", "--remote"], {
      stdio: "pipe",
    }),
  );
});

test("refuses a build with more than 5% fewer entries than the one served", () => {
  assert.doesNotThrow(() => checkEntryCount(209_000, 219_396));
  assert.throws(() => checkEntryCount(200_000, 219_396), /fewer than the 219396 now served/);
});

test("keeps the header and only the wanted entries, unchanged", () => {
  const xml = [
    "<!DOCTYPE JMdict [",
    '<!ENTITY v1 "Ichidan verb">',
    "]>",
    "<JMdict>",
    "<entry>\n<ent_seq>1</ent_seq>\n</entry>\n<entry>\n<ent_seq>2</ent_seq>\n</entry>\n</JMdict>\n",
  ].join("\n");
  assert.equal(
    excerpt(xml, ["2"]),
    '<!DOCTYPE JMdict [\n<!ENTITY v1 "Ichidan verb">\n]>\n<JMdict>\n<entry>\n<ent_seq>2</ent_seq>\n</entry>\n</JMdict>\n',
  );
});

test("loads the first kanji build when the database only holds JMdict", () => {
  assert.doesNotThrow(() => checkKanjiCount(13_108, undefined));
});

test("refuses a kanji build that is too small or shrinks by more than 5%", () => {
  assert.throws(() => checkKanjiCount(0, undefined), /0 kanji, fewer than 13000/);
  assert.throws(() => checkKanjiCount(13_100, 14_000), /fewer than the 14000 now served/);
  assert.doesNotThrow(() => checkKanjiCount(13_000, 13_108));
});

test("keeps the kanji header and only the wanted characters, without SKIP codes", () => {
  const xml = [
    "<kanjidic2>\n<header>\n<date_of_creation>2026-12-06</date_of_creation>\n</header>",
    "<!-- Entry for Kanji: 一 -->\n<character>\n<literal>一</literal>\n</character>",
    '<!-- Entry for Kanji: 日 -->\n<character>\n<literal>日</literal>\n<q_code qc_type="skip">3-3-1</q_code>\n<q_code qc_type="sh_desc">4c0.1</q_code>\n</character>',
    "</kanjidic2>\n",
  ].join("\n");
  assert.equal(
    kanjiExcerpt(xml, ["日"]),
    '<kanjidic2>\n<header>\n<date_of_creation>2026-12-06</date_of_creation>\n</header>\n<!-- Entry for Kanji: 日 -->\n<character>\n<literal>日</literal>\n<q_code qc_type="sh_desc">4c0.1</q_code>\n</character>\n</kanjidic2>\n',
  );
});
