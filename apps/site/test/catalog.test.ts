import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import GithubSlugger from "github-slugger";
import { describe, expect, it } from "vitest";
import { DICTIONARIES, isLive } from "../src/data/catalog";

function siteFile(path: string): string {
  return readFileSync(join(import.meta.dirname, "..", path), "utf8");
}

describe("catalog", () => {
  it("gives every dictionary its own colour token", () => {
    const css = siteFile("src/styles/global.css");
    for (const dictionary of DICTIONARIES) {
      expect(css).toMatch(new RegExp(`--${dictionary.slug}: #[0-9a-f]{6};`));
    }
  });

  it("sends each language path to its dictionary page", () => {
    const redirects = siteFile("public/_redirects");
    for (const dictionary of DICTIONARIES) {
      expect(redirects).toContain(`/${dictionary.lang} /${dictionary.slug} 301`);
    }
  });

  it("has a share image for every dictionary page, drawn by pnpm og:build", () => {
    const missing = DICTIONARIES.map((dictionary) => `public/og/${dictionary.slug}.png`).filter(
      (path) => !existsSync(join(import.meta.dirname, "..", path)),
    );
    expect(missing).toEqual([]);
  });

  it("lists live dictionaries before the ones coming soon", () => {
    const live = DICTIONARIES.map(isLive);
    expect(live).toEqual(live.toSorted((a, b) => Number(b) - Number(a)));
  });

  it("links each dictionary page to its own section of the data docs", () => {
    const slugger = new GithubSlugger();
    const sections = [...siteFile("src/content/docs/data.md").matchAll(/^#+ (.+)$/gm)].map(
      ([, heading]) => slugger.slug(heading ?? ""),
    );
    for (const dictionary of DICTIONARIES) {
      expect(sections).toContain(dictionary.credits);
    }
  });

  it("credits KANJIDIC2 with a link to its project page, as the EDRDG licence asks", () => {
    expect(siteFile("src/content/docs/data.md")).toContain(
      "https://www.edrdg.org/wiki/index.php/KANJIDIC_Project",
    );
  });
});
