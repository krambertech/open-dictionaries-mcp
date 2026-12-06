import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { checkEntryCount, isFirstLoad } from "./load-jmdict.mjs";
import { excerpt } from "./record-jmdict-fixture.mjs";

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

test("treats only a missing entry table as a first load", () => {
  assert.equal(isFirstLoad({ stderr: "D1_ERROR: no such table: entry: SQLITE_ERROR" }), true);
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
