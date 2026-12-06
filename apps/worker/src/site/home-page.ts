import {
  DICTIONARIES,
  endpointPath,
  isLive,
  pagePath,
  type SiteDictionary,
  SUGGEST_URL,
} from "./catalog";
import { statusChip } from "./content";
import { type Html, html } from "./html";
import { icon } from "./icons";
import { page } from "./layout";
import { SITE_DESCRIPTION, websiteData } from "./seo";

function shelfItem(dictionary: SiteDictionary): Html {
  const tile = html`<img src="${dictionary.icon}" alt="" width="160" height="160" />`;
  return html`
    <li>
      ${
        isLive(dictionary)
          ? html`<a class="face" href="${pagePath(dictionary)}" aria-label="${dictionary.name}"
              >${tile}</a
            >`
          : html`<span class="face">${tile}</span>`
      }
      <p><b>${dictionary.name}</b><span>${dictionary.language.english}</span></p>
    </li>
  `;
}

function dictionaryRow(dictionary: SiteDictionary, origin: string): Html {
  const live = isLive(dictionary);
  return html`
    <li class="dict-row">
      <img class="tile" src="${dictionary.icon}" alt="" width="56" height="56" />
      <h3>
        ${live ? html`<a href="${pagePath(dictionary)}">${dictionary.name}</a>` : dictionary.name}
      </h3>
      <p class="meta">
        <span>${dictionary.language.english}</span> ·
        <span lang="${dictionary.language.code}">${dictionary.language.native}</span> ·
        <span>${dictionary.publisher.shortName}</span> · <span>${dictionary.license.name}</span>
      </p>
      <code class="url">${origin}${endpointPath(dictionary)}</code>
      ${
        dictionary.acknowledgement &&
        html`<p class="note">
          ${dictionary.acknowledgement.text}
          <a href="${dictionary.acknowledgement.licenceUrl}">Licence</a>
          ${dictionary.acknowledgement.projects.map(
            (project) =>
              html`<span aria-hidden="true"> · </span><a href="${project.url}">${project.name}</a>`,
          )}
        </p>`
      }
      <div class="end">
        ${statusChip(dictionary)}
        ${live && html`<a class="button" href="${pagePath(dictionary)}">Set up ${icon("arrow")}</a>`}
      </div>
    </li>
  `;
}

const SUGGEST_ROW = html`
  <li class="dict-row">
    <span class="ghost-tile">${icon("plus")}</span>
    <h3>Suggest a dictionary</h3>
    <p class="meta">Any open dictionary whose license allows a hosted service.</p>
    <div class="end">
      <a class="button" href="${SUGGEST_URL}">Open an issue ${icon("external")}</a>
    </div>
  </li>
`;

export function homePage(origin: string): string {
  const body = html`
    <div class="wrap">
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <h1 id="hero-title">Open dictionaries for your AI assistant</h1>
          <p class="lede">
            Connect Claude, ChatGPT and other assistants to real dictionaries through the Model
            Context Protocol (MCP). Each dictionary is one URL. Answers come from the dictionary,
            with its credit.
          </p>
          <div class="actions">
            <a class="button primary" href="#dictionaries">Choose a dictionary ${icon("arrow")}</a>
            <a class="button" href="/docs">Read the docs</a>
          </div>
          <p class="hero-note">
            Free and open source. No account, no API key. Every dictionary is a remote MCP server
            over Streamable HTTP.
          </p>
        </div>
        <ul class="shelf" aria-label="Dictionaries">
          ${DICTIONARIES.map(shelfItem)}
          <li>
            <a class="face ghost" href="${SUGGEST_URL}" aria-label="Suggest a dictionary"
              >${icon("plus")}</a
            >
            <p><b>Yours next?</b><span>Suggest one</span></p>
          </li>
        </ul>
      </section>

      <section class="section" id="dictionaries" aria-labelledby="dictionaries-title">
        <div class="section-head">
          <h2 id="dictionaries-title">Dictionaries</h2>
          <p>One MCP server per dictionary. Each has its own URL, license and credit line.</p>
        </div>
        <div class="section-body">
          <ul class="dict-list">
            ${DICTIONARIES.map((dictionary) => dictionaryRow(dictionary, origin))} ${SUGGEST_ROW}
          </ul>
        </div>
      </section>

      <section class="section" aria-labelledby="how-title">
        <div class="section-head">
          <h2 id="how-title">How it works</h2>
          <p>Setup takes about a minute and needs no code.</p>
        </div>
        <div class="section-body">
          <ol class="numbered">
            <li>
              <h3>Pick a dictionary and copy its URL</h3>
              <p>Every dictionary page shows its server URL and a button to copy it.</p>
            </li>
            <li>
              <h3>Add it to your assistant</h3>
              <p>
                Choose your assistant on the dictionary page and follow its steps. In Claude and
                ChatGPT it is a custom connector. In VS Code and Grok Build it is an MCP server.
              </p>
            </li>
            <li>
              <h3>Ask about a word</h3>
              <p>
                Your assistant looks the word up when it needs to and answers from the entry. Any
                form of a word works, and the answer names the source.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section class="section" aria-labelledby="why-title">
        <div class="section-head">
          <h2 id="why-title">Answers you can check</h2>
          <p>
            A model's memory of a language is a guess. A dictionary is a record kept by the people
            who study the language.
          </p>
        </div>
        <div class="section-body">
          <div class="facts">
            <div>
              ${icon("eye")}
              <h3>Only what the dictionary publishes</h3>
              <p>
                Drafts and internal notes in the source are filtered out before an answer is sent.
              </p>
            </div>
            <div>
              ${icon("quote")}
              <h3>Credit on every entry</h3>
              <p>Every entry ends with the source, its license and a link to it.</p>
            </div>
            <div>
              ${icon("lock")}
              <h3>No account, no key, no tracking</h3>
              <p>
                The servers are public and read-only. Pages set no cookies and load no analytics.
              </p>
            </div>
            <div>
              ${icon("code")}
              <h3>Open source</h3>
              <p>
                The code is MIT-licensed and on GitHub. Each dictionary keeps its own license.
                <a href="/docs/data">Data and licenses</a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
  return page(
    {
      path: "/",
      title: "Open Dictionaries: dictionary MCP servers for Claude, ChatGPT and AI assistants",
      description: SITE_DESCRIPTION,
      section: "home",
      image: {
        path: "/og/home.png",
        alt: "Open Dictionaries: open dictionaries for your AI assistant",
      },
      structuredData: [websiteData()],
    },
    body,
  );
}
