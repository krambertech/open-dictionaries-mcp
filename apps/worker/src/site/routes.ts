import { EMBEDDED_ASSETS } from "./assets.generated";
import { SITE_ORIGIN } from "./catalog";
import { DICTIONARY_PAGES, dictionaryPage } from "./dictionary-page";
import { DOCS_PAGES, docsPage } from "./docs-pages";
import { homePage } from "./home-page";
import { html } from "./html";
import { page } from "./layout";
import { robotsTxt, sitemapXml, webManifest } from "./seo";

export const SITE_SCRIPT = `for (const button of document.querySelectorAll("[data-copy]")) {
  const input = document.getElementById(button.dataset.copy);
  const state = document.getElementById(button.dataset.copy + "-state");
  button.hidden = false;
  input.addEventListener("focus", () => input.select());
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(input.value);
      state.textContent = "Copied. Now paste it into your assistant.";
    } catch {
      input.select();
      state.textContent = "Press Ctrl+C or Cmd+C to copy.";
    }
  });
}

for (const picker of document.querySelectorAll("[data-picker]")) {
  const list = picker.querySelector("[role=tablist]");
  const tabs = [...list.querySelectorAll("[role=tab]")];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  const select = (index, focus) => {
    tabs.forEach((tab, at) => {
      const selected = at === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[at].hidden = !selected;
    });
    if (focus) tabs[index].focus();
  };
  for (const panel of panels) {
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", panel.id.replace("guide-", "tab-"));
    panel.tabIndex = 0;
  }
  tabs.forEach((tab, index) => tab.addEventListener("click", () => select(index, false)));
  list.addEventListener("keydown", (event) => {
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next;
    if (event.key in moves) next = (current + moves[event.key] + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    select(next, true);
  });
  picker.classList.add("is-tabbed");
  list.hidden = false;
  select(0, false);
}
`;

const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "public, max-age=300",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

const SITE_HOST = new URL(SITE_ORIGIN).host;

function decode(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function respond(
  request: Request,
  body: BodyInit,
  headers: Record<string, string>,
  status = 200,
): Response {
  const url = new URL(request.url);
  const indexing: Record<string, string> =
    url.host === SITE_HOST ? {} : { "x-robots-tag": "noindex" };
  return new Response(request.method === "HEAD" ? null : body, {
    status,
    headers: { ...headers, ...indexing },
  });
}

function text(request: Request, body: string, type: string): Response {
  return respond(request, body, {
    "content-type": type,
    "cache-control": "public, max-age=3600",
    "x-content-type-options": "nosniff",
  });
}

function notFoundPage(): string {
  return page(
    {
      path: "/404",
      canonical: false,
      title: "Page not found · Open Dictionaries",
      description: "This page does not exist.",
      section: "home",
      image: { path: "/og/home.png", alt: "Open Dictionaries" },
      structuredData: [],
    },
    html`
      <div class="wrap prose page-top">
        <h1>Page not found</h1>
        <p class="lede">There is no page at this address.</p>
        <p>
          Go to <a href="/">the list of dictionaries</a> or <a href="/docs">the documentation</a>.
          MCP endpoints such as <code>/et/mcp</code> answer MCP clients, not browsers.
        </p>
      </div>
    `,
  );
}

function indexedPaths(): string[] {
  return ["/", ...DICTIONARY_PAGES.keys(), ...DOCS_PAGES.map((doc) => doc.path)];
}

const TEXT_PATHS = new Set(["/robots.txt", "/sitemap.xml", "/site.webmanifest", "/site.js"]);

function isKnownPath(path: string, origin: string): boolean {
  return (
    path in EMBEDDED_ASSETS ||
    TEXT_PATHS.has(path) ||
    DICTIONARY_PAGES.has(path) ||
    docsPage(path, origin) !== undefined
  );
}

export function siteResponse(request: Request): Response | undefined {
  if (request.method !== "GET" && request.method !== "HEAD") return undefined;
  const url = new URL(request.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  if (path !== url.pathname && isKnownPath(path, url.origin)) {
    return Response.redirect(new URL(`${path}${url.search}`, url.origin).href, 301);
  }

  const asset = EMBEDDED_ASSETS[path];
  if (asset) {
    const immutable = path.startsWith("/fonts/") ? ", immutable" : "";
    return respond(request, decode(asset.base64), {
      "content-type": asset.type,
      "cache-control": `public, max-age=86400${immutable}`,
      "x-content-type-options": "nosniff",
      "access-control-allow-origin": "*",
    });
  }

  if (path === "/robots.txt") return text(request, robotsTxt(), "text/plain; charset=utf-8");
  if (path === "/sitemap.xml")
    return text(request, sitemapXml(indexedPaths()), "application/xml; charset=utf-8");
  if (path === "/site.webmanifest")
    return text(request, webManifest(), "application/manifest+json");
  if (path === "/site.js") return text(request, SITE_SCRIPT, "text/javascript; charset=utf-8");

  if (path === "/") return respond(request, homePage(url.origin), PAGE_HEADERS);

  const dictionary = DICTIONARY_PAGES.get(path);
  if (dictionary) return respond(request, dictionaryPage(dictionary, url.origin), PAGE_HEADERS);

  const docs = docsPage(path, url.origin);
  if (docs) return respond(request, docs, PAGE_HEADERS);

  return undefined;
}

export function notFound(request: Request): Response {
  const accepts = request.headers.get("accept") ?? "";
  if (!accepts.includes("text/html")) {
    return respond(request, "Not found", { "content-type": "text/plain; charset=utf-8" }, 404);
  }
  return respond(request, notFoundPage(), { ...PAGE_HEADERS, "x-robots-tag": "noindex" }, 404);
}
