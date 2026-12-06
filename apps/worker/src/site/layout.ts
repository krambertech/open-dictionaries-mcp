import {
  DICTIONARIES,
  isLive,
  MAKER,
  pagePath,
  REPOSITORY_URL,
  SITE_NAME,
  SITE_ORIGIN,
  SUGGEST_URL,
} from "./catalog";
import { type Html, html, jsonLd, trusted } from "./html";
import { icon } from "./icons";
import { STYLES } from "./styles";

export type Section = "home" | "dictionary" | "docs";

export interface ShareImage {
  path: string;
  alt: string;
}

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  section: Section;
  image: ShareImage;
  structuredData: unknown[];
  canonical?: false;
}

export function canonicalUrl(path: string): string {
  return new URL(path, SITE_ORIGIN).href;
}

function head(meta: PageMeta): Html {
  const canonical = canonicalUrl(meta.path);
  const image = canonicalUrl(meta.image.path);
  return html`
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${meta.title}</title>
    <meta name="description" content="${meta.description}" />
    ${meta.canonical !== false && html`<link rel="canonical" href="${canonical}" />`}
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#f9fafb" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#0d0f14" media="(prefers-color-scheme: dark)" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link
      rel="preload"
      href="/fonts/source-serif-4-latin.woff2"
      as="font"
      type="font/woff2"
      crossorigin
    />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="${meta.title}" />
    <meta property="og:description" content="${meta.description}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${meta.image.alt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${meta.title}" />
    <meta name="twitter:description" content="${meta.description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${meta.image.alt}" />
    <style>
      ${trusted(STYLES)}
    </style>
    ${meta.structuredData.map(jsonLd)}
  `;
}

function header(section: Section): Html {
  const current = (name: Section) => trusted(section === name ? ' aria-current="true"' : "");
  return html`
    <header class="site-head">
      <div class="wrap">
        <a class="brand" href="/"
          ><img src="/favicon.svg" alt="" width="28" height="28" />${SITE_NAME}</a
        >
        <nav class="site-nav" aria-label="Main">
          <a class="nav-dicts" href="/#dictionaries" ${current("dictionary")}>Dictionaries</a>
          <a href="/docs" ${current("docs")}>Docs</a>
          <a href="${REPOSITORY_URL}" aria-label="GitHub"
            ><span class="gh-label">GitHub</span>${icon("external")}</a
          >
        </nav>
      </div>
    </header>
  `;
}

function footer(): Html {
  const live = DICTIONARIES.filter(isLive);
  return html`
    <footer class="site-foot">
      <div class="wrap foot-grid">
        <div class="about">
          <h2>${SITE_NAME}</h2>
          <p>
            Open dictionaries as hosted MCP servers. Free to use, no account, open source under the
            MIT license.
          </p>
          <p class="maker">Made by <a href="${MAKER.url}">${MAKER.name}</a></p>
        </div>
        <nav aria-label="Footer dictionaries">
          <h2>Dictionaries</h2>
          <ul>
            ${DICTIONARIES.map(
              (dictionary) =>
                html`<li>
                  ${
                    isLive(dictionary)
                      ? html`<a href="${pagePath(dictionary)}">${dictionary.name}</a>`
                      : html`${dictionary.name} <span class="muted">(in progress)</span>`
                  }
                </li>`,
            )}
            <li><a href="${SUGGEST_URL}">Suggest a dictionary</a></li>
          </ul>
        </nav>
        <nav aria-label="Footer docs">
          <h2>Docs</h2>
          <ul>
            <li><a href="/docs/setup">Set up</a></li>
            <li><a href="/docs/tools">Tools</a></li>
            <li><a href="/docs/data">Data and licenses</a></li>
            <li><a href="/docs/privacy">Privacy</a></li>
            <li><a href="${REPOSITORY_URL}">Source code</a></li>
          </ul>
        </nav>
        <div class="legal">
          ${live.map(
            (dictionary) =>
              html`<p>
                ${dictionary.name} data © ${dictionary.publisher.name},
                <a href="${dictionary.license.url}">${dictionary.license.name}</a>. This project is
                independent and not affiliated with ${dictionary.publisher.shortName}.
              </p>`,
          )}
          <p>
            Made by <a href="${MAKER.url}">${MAKER.name}</a>. Code MIT. Each dictionary keeps its
            own license.
          </p>
        </div>
      </div>
    </footer>
  `;
}

export function page(meta: PageMeta, body: Html): string {
  return `<!doctype html>\n${
    html`
      <html lang="en">
        <head>
          ${head(meta)}
        </head>
        <body>
          <a class="skip" href="#main">Skip to content</a>
          ${header(meta.section)}
          <main id="main">${body}</main>
          ${footer()}
          <script src="/site.js" defer></script>
        </body>
      </html>
    `.value
  }`;
}
