import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sources = join(root, "apps/worker/site-assets");
const rendered = join(sources, "rendered");
const output = join(root, "apps/worker/src/site/assets.generated.ts");

const { values } = parseArgs({
  options: {
    "embed-only": { type: "boolean", default: false },
    chrome: {
      type: "string",
      default: process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    },
  },
});

const ICONS = ["open-dictionaries", "et", "nb", "nn", "ja", "pl", "sv", "zh", "fr", "de", "es"];
const SHARE_CARDS = ["home", "et", "nb", "nn", "docs"];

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
  for (const icon of ICONS) {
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
  for (const card of SHARE_CARDS) {
    execFileSync(values.chrome, [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--window-size=1200,630",
      `--screenshot=${join(rendered, `og-${card}.png`)}`,
      pathToFileURL(join(sources, "og", `${card}.html`)).href,
    ]);
  }
}

const SERVED = {
  "/favicon.ico": ["rendered/favicon.ico", "image/x-icon"],
  "/favicon.svg": ["icons/open-dictionaries.svg", "image/svg+xml"],
  "/apple-touch-icon.png": ["rendered/apple-touch-icon.png", "image/png"],
  "/icons/open-dictionaries.svg": ["icons/open-dictionaries.svg", "image/svg+xml"],
  "/icons/open-dictionaries-512.png": ["rendered/open-dictionaries-512.png", "image/png"],
  "/icons/open-dictionaries-192.png": ["rendered/open-dictionaries-192.png", "image/png"],
  "/icons/et.svg": ["icons/et.svg", "image/svg+xml"],
  "/icons/et-512.png": ["rendered/et-512.png", "image/png"],
  "/icons/nb.svg": ["icons/nb.svg", "image/svg+xml"],
  "/icons/nb-512.png": ["rendered/nb-512.png", "image/png"],
  "/icons/nn.svg": ["icons/nn.svg", "image/svg+xml"],
  "/icons/nn-512.png": ["rendered/nn-512.png", "image/png"],
  "/icons/ja.svg": ["icons/ja.svg", "image/svg+xml"],
  "/icons/ja-512.png": ["rendered/ja-512.png", "image/png"],
  "/icons/pl.svg": ["icons/pl.svg", "image/svg+xml"],
  "/icons/pl-512.png": ["rendered/pl-512.png", "image/png"],
  "/icons/sv.svg": ["icons/sv.svg", "image/svg+xml"],
  "/icons/sv-512.png": ["rendered/sv-512.png", "image/png"],
  "/icons/zh.svg": ["icons/zh.svg", "image/svg+xml"],
  "/icons/zh-512.png": ["rendered/zh-512.png", "image/png"],
  "/icons/fr.svg": ["icons/fr.svg", "image/svg+xml"],
  "/icons/fr-512.png": ["rendered/fr-512.png", "image/png"],
  "/icons/de.svg": ["icons/de.svg", "image/svg+xml"],
  "/icons/de-512.png": ["rendered/de-512.png", "image/png"],
  "/icons/es.svg": ["icons/es.svg", "image/svg+xml"],
  "/icons/es-512.png": ["rendered/es-512.png", "image/png"],
  "/og/home.png": ["rendered/og-home.png", "image/png"],
  "/og/et.png": ["rendered/og-et.png", "image/png"],
  "/og/nb.png": ["rendered/og-nb.png", "image/png"],
  "/og/nn.png": ["rendered/og-nn.png", "image/png"],
  "/og/docs.png": ["rendered/og-docs.png", "image/png"],
  "/clients/claude.svg": ["clients/claude.svg", "image/svg+xml"],
  "/clients/chatgpt.svg": ["clients/chatgpt.svg", "image/svg+xml"],
  "/clients/vscode.svg": ["clients/vscode.svg", "image/svg+xml"],
  "/clients/grok-build.svg": ["clients/grok-build.svg", "image/svg+xml"],
  "/clients/claude-code.svg": ["clients/claude-code.svg", "image/svg+xml"],
  "/fonts/source-serif-4-latin.woff2": [
    "fonts/source-serif-4-latin-wght-normal.woff2",
    "font/woff2",
  ],
  "/fonts/source-serif-4-latin-ext.woff2": [
    "fonts/source-serif-4-latin-ext-wght-normal.woff2",
    "font/woff2",
  ],
  "/fonts/OFL.txt": ["fonts/OFL.txt", "text/plain; charset=utf-8"],
};

function embed() {
  const entries = Object.entries(SERVED).map(([path, [file, type]]) => {
    const base64 = readFileSync(join(sources, file)).toString("base64");
    return `  ${JSON.stringify(path)}: { type: ${JSON.stringify(type)}, base64: ${JSON.stringify(base64)} },`;
  });
  const source = [
    "export interface EmbeddedAsset {",
    "  type: string;",
    "  base64: string;",
    "}",
    "",
    "export const EMBEDDED_ASSETS: Record<string, EmbeddedAsset> = {",
    ...entries,
    "};",
    "",
  ].join("\n");
  writeFileSync(output, source);
  execFileSync("pnpm", ["exec", "oxfmt", output], { cwd: root });
  console.log(`Wrote ${Object.keys(SERVED).length} assets to ${output}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!values["embed-only"]) render();
  embed();
}
