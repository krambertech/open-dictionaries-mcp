import assert from "node:assert/strict";
import { test } from "node:test";
import { outlineText } from "./site-art.mjs";

const drawn = (text, options = {}) => outlineText(text, { size: 40, fill: "#000", ...options });

test("draws text as outlines from the site's font files, so no installed font is needed", () => {
  const { svg } = drawn("Sõnaveeb");
  assert.match(svg, /^<path d="M[^"]+" fill="#000"\/>$/);
});

test("applies the weight axis of the variable font", () => {
  assert.ok(drawn("Sõnaveeb", { weight: 780 }).width > drawn("Sõnaveeb", { weight: 400 }).width);
});

test("falls back to the latin-ext subset for letters the latin subset lacks", () => {
  assert.ok(drawn("Wikisłownik").width > drawn("Wikisownik").width);
});

test("refuses a character no font in the stack draws, rather than drawing a blank box", () => {
  assert.throws(() => drawn("中"), /No font in the stack draws “中”/);
});

test("centres text on x when anchored in the middle", () => {
  const start = drawn("ä", { x: 27 }).svg.match(/M(-?[\d.]+)/)[1];
  const middle = drawn("ä", { x: 27, anchor: "middle" }).svg.match(/M(-?[\d.]+)/)[1];
  assert.ok(Number(middle) < Number(start));
});
