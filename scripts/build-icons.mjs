import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sources = join(root, "apps/worker/site-assets");
const rendered = join(sources, "rendered");
const output = join(root, "apps/worker/src/icons.generated.ts");

const DICTIONARY_ICONS = ["et", "nb", "nn", "ja", "pl", "sv", "zh", "fr", "de", "es"];

const { values } = parseArgs({ options: { "embed-only": { type: "boolean", default: false } } });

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
  rasterize(mark, 180, join(rendered, "apple-touch-icon.png"));
  const smallMark = join(sources, "icons/open-dictionaries-small.svg");
  const favicon = [16, 32, 48].map((size) => {
    const file = join(rendered, `favicon-${size}.png`);
    rasterize(size < 48 ? smallMark : mark, size, file);
    return { size, data: readFileSync(file) };
  });
  writeFileSync(join(rendered, "favicon.ico"), icoFromPngs(favicon));
}

const SERVED = {
  "/favicon.ico": ["rendered/favicon.ico", "image/x-icon"],
  "/favicon.svg": ["icons/open-dictionaries.svg", "image/svg+xml"],
  "/apple-touch-icon.png": ["rendered/apple-touch-icon.png", "image/png"],
  "/icons/open-dictionaries.svg": ["icons/open-dictionaries.svg", "image/svg+xml"],
  "/icons/open-dictionaries-192.png": ["rendered/open-dictionaries-192.png", "image/png"],
  "/icons/open-dictionaries-512.png": ["rendered/open-dictionaries-512.png", "image/png"],
  ...Object.fromEntries(
    DICTIONARY_ICONS.flatMap((code) => [
      [`/icons/${code}.svg`, [`icons/${code}.svg`, "image/svg+xml"]],
      [`/icons/${code}-512.png`, [`rendered/${code}-512.png`, "image/png"]],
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
  if (!values["embed-only"]) render();
  embed();
}
