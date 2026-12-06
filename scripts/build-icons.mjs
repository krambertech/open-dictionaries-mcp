import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DICTIONARIES } from "../apps/site/src/data/catalog.ts";
import { dictionaryMark, root, site, siteColours } from "./site-art.mjs";

const sources = join(root, "apps/worker/site-assets");
const rendered = join(sources, "rendered");
const output = join(root, "apps/worker/src/icons.generated.ts");

const DICTIONARY_ICONS = DICTIONARIES.map((dictionary) => dictionary.slug);

const { values } = parseArgs({ options: { "embed-only": { type: "boolean", default: false } } });

function draw() {
  mkdirSync(join(sources, "icons"), { recursive: true });
  const colours = siteColours();
  for (const dictionary of DICTIONARIES) {
    const colour = colours[dictionary.slug];
    if (!colour) throw new Error(`global.css has no --${dictionary.slug} colour.`);
    writeFileSync(
      join(sources, "icons", `${dictionary.slug}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${dictionaryMark(dictionary, colour)}</svg>\n`,
    );
  }
  copyFileSync(join(site, "public/favicon.svg"), join(sources, "icons/open-dictionaries.svg"));
}

function rasterize(svg, size, out) {
  execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svg, "-o", out]);
}

export function icoFromPngs(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, data }, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...pngs.map(({ data }) => data)]);
}

function render() {
  mkdirSync(rendered, { recursive: true });
  for (const icon of ["open-dictionaries", ...DICTIONARY_ICONS]) {
    rasterize(join(sources, "icons", `${icon}.svg`), 512, join(rendered, `${icon}-512.png`));
  }
  const mark = join(sources, "icons/open-dictionaries.svg");
  rasterize(mark, 192, join(rendered, "open-dictionaries-192.png"));
  const favicon = [16, 32, 48].map((size) => {
    const file = join(rendered, `favicon-${size}.png`);
    rasterize(mark, size, file);
    return { size, data: readFileSync(file) };
  });
  writeFileSync(join(rendered, "favicon.ico"), icoFromPngs(favicon));
}

const SERVED = {
  "/favicon.ico": ["rendered/favicon.ico", "image/x-icon"],
  "/icons/open-dictionaries.svg": ["icons/open-dictionaries.svg", "image/svg+xml"],
  "/icons/open-dictionaries-192.png": ["rendered/open-dictionaries-192.png", "image/png"],
  "/icons/open-dictionaries-512.png": ["rendered/open-dictionaries-512.png", "image/png"],
  ...Object.fromEntries(
    DICTIONARY_ICONS.flatMap((slug) => [
      [`/icons/${slug}.svg`, [`icons/${slug}.svg`, "image/svg+xml"]],
      [`/icons/${slug}-512.png`, [`rendered/${slug}-512.png`, "image/png"]],
    ]),
  ),
};

function embed() {
  const entries = Object.entries(SERVED).map(([path, [file, type]]) => {
    const base64 = readFileSync(join(sources, file)).toString("base64");
    return `  ${JSON.stringify(path)}: { type: ${JSON.stringify(type)}, base64: ${JSON.stringify(base64)} },`;
  });
  const source = [
    "export interface EmbeddedIcon {",
    "  type: string;",
    "  base64: string;",
    "}",
    "",
    "export const ICONS: Record<string, EmbeddedIcon> = {",
    ...entries,
    "};",
    "",
  ].join("\n");
  writeFileSync(output, source);
  execFileSync("pnpm", ["exec", "oxfmt", output], { cwd: root });
  console.log(`Wrote ${Object.keys(SERVED).length} icons to ${output}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!values["embed-only"]) {
    draw();
    render();
  }
  embed();
}
