import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DICTIONARIES, endpointUrl, isLive, SITE_ORIGIN } from "../apps/site/src/data/catalog.ts";
import {
  dictionaryMark,
  lightTokens,
  outlineText,
  projectMark,
  renderPng,
  site,
  siteColours,
} from "./site-art.mjs";

const WIDTH = 1200;
const HEIGHT = 630;
const MARGIN = 80;
const RIGHT = WIDTH - MARGIN;

const colours = siteColours();
const tokens = lightTokens();
const out = join(site, "public/og");
mkdirSync(out, { recursive: true });

function text(content, options) {
  const drawn = outlineText(content, options);
  const left =
    options.x - { start: 0, middle: drawn.width / 2, end: drawn.width }[options.anchor ?? "start"];
  if (left < MARGIN - 1 || left + drawn.width > RIGHT + 1) {
    throw new Error(`“${content}” runs outside the image margins.`);
  }
  return { ...drawn, left };
}

function page(body) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="${tokens.ground}"/>` +
    projectMark({ x: MARGIN, y: 72, size: 56 }) +
    text("Open Dictionaries", { x: 154, y: 110, size: 27, weight: 700, fill: tokens.ink }).svg +
    body +
    `</svg>`
  );
}

function field(content, { y, size }) {
  const label = text(content, { x: MARGIN + 27, y: y + 44, size, face: "mono", fill: tokens.ink });
  const width = Math.round(label.width + 54);
  return {
    right: MARGIN + width,
    svg:
      `<rect x="${MARGIN}" y="${y}" width="${width}" height="68" rx="14" fill="${tokens.surface}" stroke="${tokens["rule-strong"]}" stroke-width="2"/>` +
      label.svg,
  };
}

function dictionaryImage(dictionary) {
  const url = endpointUrl(dictionary);
  const address = field(url, { y: 490, size: url.length > 36 ? 24 : 27 });
  const note = text(
    isLive(dictionary) ? "MCP server · free, no account" : "MCP server · coming soon",
    {
      x: RIGHT,
      y: 532,
      size: 23,
      weight: 600,
      anchor: "end",
      fill: tokens["ink-3"],
    },
  );
  if (address.right + 24 > note.left) throw new Error(`${url} runs into the note beside it.`);
  return page(
    dictionaryMark(dictionary, colours[dictionary.slug], { x: MARGIN, y: 225, size: 168 }) +
      text(dictionary.name, {
        x: 285,
        y: 303,
        size: dictionary.name.length > 14 ? 60 : 68,
        weight: 780,
        letterSpacing: -1.5,
        fill: tokens.ink,
      }).svg +
      text(`${dictionary.language.english} dictionary for your AI assistant`, {
        x: 285,
        y: 370,
        size: 30,
        fill: tokens["ink-2"],
      }).svg +
      address.svg +
      note.svg,
  );
}

function homeImage() {
  const live = DICTIONARIES.filter(isLive);
  const markSize = 64;
  const gap = 12;
  const marksWidth = live.length * markSize + (live.length - 1) * gap;
  const marks = live
    .map((dictionary, index) =>
      dictionaryMark(dictionary, colours[dictionary.slug], {
        x: RIGHT - marksWidth + index * (markSize + gap),
        y: 492,
        size: markSize,
      }),
    )
    .join("");
  const headline = { x: MARGIN, size: 76, weight: 780, letterSpacing: -2, fill: tokens.ink };
  const subline = { x: MARGIN, size: 30, fill: tokens["ink-2"] };
  const address = field(new URL(SITE_ORIGIN).host, { y: 490, size: 27 });
  if (address.right + 24 > RIGHT - marksWidth) throw new Error("The address runs into the marks.");
  return page(
    text("Open dictionaries", { ...headline, y: 242 }).svg +
      text("for AI assistants", { ...headline, y: 324 }).svg +
      text("MCP servers for Claude, ChatGPT and other assistants.", { ...subline, y: 392 }).svg +
      text("Free, no account.", { ...subline, y: 434 }).svg +
      address.svg +
      marks,
  );
}

renderPng(homeImage(), join(out, "home.png"));
for (const dictionary of DICTIONARIES) {
  renderPng(dictionaryImage(dictionary), join(out, `${dictionary.slug}.png`));
}
console.log(`Wrote ${DICTIONARIES.length + 1} images to ${out}`);
