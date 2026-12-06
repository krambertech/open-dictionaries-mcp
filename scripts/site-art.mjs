import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { create } from "fontkitten";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const site = join(root, "apps/site");

const siteFont = (name) => join(site, "public/fonts", `atkinson-hyperlegible-${name}.woff2`);
const FACES = {
  sans: [{ file: siteFont("next-latin") }, { file: siteFont("next-latin-ext") }],
  mono: [{ file: siteFont("mono-latin") }, { file: siteFont("mono-latin-ext") }],
  ja: [{ file: "/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc", name: "HiraginoSans-W6" }],
  zh: [{ file: "/System/Library/Fonts/Hiragino Sans GB.ttc", name: "HiraginoSansGB-W6" }],
};
const MARK_GLYPH = {
  ja: { face: "ja", y: 47, size: 33 },
  zh: { face: "zh", y: 47, size: 33 },
};
const LATIN_MARK_GLYPH = { face: "sans", y: 49, size: 42 };

const css = () => readFileSync(join(site, "src/styles/global.css"), "utf8");

export function siteColours() {
  return Object.fromEntries(
    [...css().matchAll(/--([a-z-]+): (#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]),
  );
}

function oklchToHex(lightness, chroma, hue) {
  const radians = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${linear
    .map((channel) => {
      const clamped = Math.min(1, Math.max(0, channel));
      const encoded = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
      return Math.round(encoded * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

export function lightTokens() {
  const light = css().slice(0, css().indexOf("@media (prefers-color-scheme: dark)"));
  return Object.fromEntries(
    [...light.matchAll(/--([a-z0-9-]+): oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\);/g)].map(
      ([, name, lightness, chroma, hue]) => [
        name,
        oklchToHex(Number(lightness) / 100, Number(chroma), Number(hue)),
      ],
    ),
  );
}

function variableInstance(buffer, weight) {
  const base = create(buffer);
  const font = new base.constructor(new base.stream.constructor(buffer), [weight]);
  Object.defineProperty(font, "_variationProcessor", { value: null, configurable: true });
  // oxlint-disable-next-line no-underscore-dangle -- fontkitten skips the weight axis for WOFF2 outlines, so the glyphs are decoded here without it and varied below
  font._transformGlyfTable();
  Reflect.deleteProperty(font, "_variationProcessor");
  // oxlint-disable-next-line no-underscore-dangle -- this private processor is what applies the font's weight deltas
  const processor = font._variationProcessor;
  // oxlint-disable-next-line no-underscore-dangle -- the decoded WOFF2 glyphs that fontkitten draws from
  const glyphs = font._transformedGlyphs;
  const Point = glyphs.find((glyph) => glyph.points)?.points[0].constructor;
  glyphs.forEach((glyph, id) => {
    const points = glyph.points
      ? [...glyph.points]
      : (glyph.components ?? []).map(
          (component) => new Point(true, true, component.dx, component.dy),
        );
    if (points.length === 0) return;
    points.push(...[0, 1, 2, 3].map(() => new Point(false, true, 0, 0)));
    processor.transformPoints(id, points);
    glyph.components?.forEach((component, index) => {
      component.dx = points[index].x;
      component.dy = points[index].y;
    });
  });
  return font;
}

const loaded = new Map();

function fontsFor(face, weight) {
  return FACES[face].map(({ file, name }) => {
    const key = `${file}|${name ?? weight}`;
    if (!loaded.has(key)) {
      const buffer = readFileSync(file);
      loaded.set(key, name ? create(buffer, name) : variableInstance(buffer, weight));
    }
    return loaded.get(key);
  });
}

function runs(text, fonts) {
  const result = [];
  for (const character of text) {
    const font = fonts.find((candidate) =>
      candidate.hasGlyphForCodePoint(character.codePointAt(0)),
    );
    if (!font) throw new Error(`No font in the stack draws “${character}” (in “${text}”).`);
    const last = result.at(-1);
    if (last?.font === font) last.text += character;
    else result.push({ font, text: character });
  }
  return result;
}

const rounded = (d) =>
  d.replace(/-?\d+\.\d{3,}/g, (number) => String(Number(Number(number).toFixed(2))));

export function outlineText(
  text,
  { x = 0, y = 0, size, weight = 400, face = "sans", anchor = "start", letterSpacing = 0, fill },
) {
  const placed = [];
  let cursor = 0;
  for (const run of runs(text, fontsFor(face, weight))) {
    const scale = size / run.font.unitsPerEm;
    for (const glyph of run.font.glyphsForString(run.text)) {
      placed.push({ path: glyph.path.scale(scale, -scale), x: cursor });
      cursor += glyph.advanceWidth * scale + letterSpacing;
    }
  }
  const width = cursor - (placed.length > 0 ? letterSpacing : 0);
  const start = x - { start: 0, middle: width / 2, end: width }[anchor];
  const d = placed.map((glyph) => glyph.path.translate(start + glyph.x, y).toSVG()).join("");
  return { width, svg: `<path d="${rounded(d)}" fill="${fill}"/>` };
}

export function dictionaryMark(dictionary, colour, { x = 0, y = 0, size = 64 } = {}) {
  const glyph = MARK_GLYPH[dictionary.lang] ?? LATIN_MARK_GLYPH;
  const letter = outlineText(dictionary.glyph, {
    x: 27,
    y: glyph.y,
    size: glyph.size,
    weight: 700,
    face: glyph.face,
    anchor: "middle",
    fill: "#FFFFFF",
  });
  return (
    `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="14" fill="${colour}"/>` +
    letter.svg +
    `<path d="M42 -4h11v26l-5.5-4.6L42 22z" fill="#F0B443"/></svg>`
  );
}

export function projectMark({ x = 0, y = 0, size = 64 } = {}) {
  const mark = readFileSync(join(site, "public/favicon.svg"), "utf8");
  return mark.replace("<svg ", `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);
}

export function renderPng(svg, out) {
  execFileSync("rsvg-convert", ["-f", "png", "-o", out], { input: svg });
}
