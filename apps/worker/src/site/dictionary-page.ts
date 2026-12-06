import { ENTRY_TTL_SECONDS } from "../cache";
import {
  DICTIONARIES,
  endpointPath,
  isLive,
  pagePath,
  type Question,
  type SiteDictionary,
  type ToolRow,
} from "./catalog";
import {
  clientGuides,
  clientPicker,
  endpointField,
  exampleCard,
  exampleFor,
  LIMIT_SENTENCE,
  statusChip,
} from "./content";
import { type Html, html } from "./html";
import { icon } from "./icons";
import { page } from "./layout";
import { breadcrumbData, faqData, serverApplicationData } from "./seo";

const ENTRY_CACHE_DAYS = ENTRY_TTL_SECONDS / 86_400;

function questions(dictionary: SiteDictionary): Question[] {
  return [
    {
      question: `Is the ${dictionary.name} MCP server free?`,
      answer:
        "Yes. It needs no account and no API key, and the code is open source under the MIT license.",
    },
    {
      question: "Which assistants can use it?",
      answer:
        "Claude, ChatGPT, VS Code with GitHub Copilot, Grok Build, Claude Code, and any other client that supports remote MCP servers over Streamable HTTP.",
    },
    ...dictionary.questions,
    {
      question: "What does the server record about me?",
      answer:
        "For monitoring, it keeps a record of each request: the time, the address, the status and Cloudflare's request metadata, which includes your IP address. It also counts lookups by IP address for the rate limit. The word you look up is in the request body, which is not logged. The privacy page has the details.",
    },
    {
      question: "Why does every entry end with a source line?",
      answer: `The ${dictionary.license.name} license asks for credit to ${dictionary.publisher.shortName} and a link to the source. The line names the dataset, the license, the entry and the date it was retrieved.`,
    },
    {
      question: "How many lookups can I make?",
      answer: `${LIMIT_SENTENCE} That is plenty for a conversation.`,
    },
  ];
}

function toolRow(tool: ToolRow): Html {
  return html`
    <tr>
      <td><code>${tool.name}</code></td>
      <td>${tool.does}</td>
      <td>${tool.input.map((field, index) => html`${index > 0 && ", "}<code>${field}</code>`)}</td>
      <td>
        ${
          tool.available
            ? html`<span class="chip live">${icon("live")}Available</span>`
            : html`<span class="chip">${icon("clock")}Planned</span>`
        }
      </td>
    </tr>
  `;
}

export function dictionaryPage(dictionary: SiteDictionary, origin: string): string {
  const endpoint = `${origin}${endpointPath(dictionary)}`;
  const path = pagePath(dictionary);
  const example = exampleFor(dictionary);
  const creditSample = example?.toolText.split("\n").at(-1) ?? dictionary.creditLine;
  const faq = questions(dictionary);
  const lang = dictionary.language.code;
  const body = html`
    <div class="wrap">
      <nav aria-label="Breadcrumb">
        <ol class="crumbs">
          <li><a href="/#dictionaries">Dictionaries</a></li>
          <li aria-current="page">${dictionary.name}</li>
        </ol>
      </nav>
      <header class="dict-head">
        <div class="title">
          <img class="tile" src="${dictionary.icon}" alt="" width="72" height="72" />
          <h1>${dictionary.name} MCP server</h1>
        </div>
        <p class="lede">${dictionary.summary}</p>
        ${dictionary.nativeSummary && html`<p class="native" lang="${lang}">${dictionary.nativeSummary}</p>`}
        <div class="chips">
          ${statusChip(dictionary)}
          <span class="chip">${icon("key")}No sign-in</span>
          <span class="chip">${icon("eye")}Read-only</span>
        </div>
      </header>

      <section class="section" id="setup" aria-labelledby="setup-title">
        <div class="section-head">
          <h2 id="setup-title">Set it up</h2>
          <p>Two steps, about a minute. Nothing to install.</p>
        </div>
        <div class="section-body">
          <div class="setup-step">
            <label class="step-label" for="endpoint"><b>1</b>Copy the server URL</label>
            ${endpointField(endpoint, "endpoint")}
          </div>
          <div class="setup-step">
            <p class="step-label"><b>2</b>Choose your assistant and follow its steps</p>
            ${clientPicker(clientGuides(dictionary, endpoint))}
          </div>
          <p class="other-client">
            Another MCP client? Add the URL as a remote server over Streamable HTTP, with no
            authentication. <a href="/docs/setup">Setup guide</a>
          </p>
        </div>
      </section>

      ${
        dictionary.prompts.length > 0 &&
        html`
          <section class="section" aria-labelledby="ask-title">
            <div class="section-head">
              <h2 id="ask-title">Things to ask</h2>
              <p>Ask in any language. Your assistant decides when to look a word up.</p>
            </div>
            <div class="section-body">
              <ul class="prompts">
                ${dictionary.prompts.map((prompt) => html`<li>${prompt}</li>`)}
              </ul>
            </div>
          </section>
        `
      }
      ${
        example &&
        html`
          <section class="section" aria-labelledby="example-title">
            <div class="section-head">
              <h2 id="example-title">What an answer looks like</h2>
              <p>
                Your assistant reads the dictionary's answer and writes its reply from it. The
                source line stays with it.
              </p>
            </div>
            <div class="section-body">
              ${exampleCard(dictionary, example)}
              <details class="raw">
                <summary>Show the text your assistant receives${icon("plus")}</summary>
                <pre><code lang="${lang}">${example.toolText}</code></pre>
              </details>
            </div>
          </section>
        `
      }

      <section class="section" aria-labelledby="tools-title">
        <div class="section-head">
          <h2 id="tools-title">Tools</h2>
          <p>
            Read-only MCP tools over Streamable HTTP. The server reads
            ${dictionary.publisher.shortName}'s data through the ${dictionary.access}.
            <a href="/docs/tools">Tool reference</a>
          </p>
        </div>
        <div class="section-body">
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tool</th>
                  <th scope="col">What it does</th>
                  <th scope="col">Input</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                ${dictionary.tools.map(toolRow)}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="section" aria-labelledby="credit-title">
        <div class="section-head">
          <h2 id="credit-title">Data and credit</h2>
          <p>
            The dictionary belongs to its publisher. This server passes it on under its license.
            <a href="/docs/data">Data and licenses</a>
          </p>
        </div>
        <div class="section-body">
          <dl class="facts-list">
            <dt>Dictionary</dt>
            <dd><a href="${dictionary.sourceUrl}">${dictionary.name}</a></dd>
            <dt>Publisher</dt>
            <dd><a href="${dictionary.publisher.url}">${dictionary.publisher.name}</a></dd>
            <dt>Dataset</dt>
            <dd lang="${lang}">${dictionary.dataset}</dd>
            <dt>Access</dt>
            <dd>${dictionary.access}</dd>
            <dt>License</dt>
            <dd><a href="${dictionary.license.url}">${dictionary.license.name}</a></dd>
            <dt>Cache</dt>
            <dd>Answers are kept for up to ${ENTRY_CACHE_DAYS} days</dd>
          </dl>
          <div class="pair">
            <p>Every entry ends with a line like this:</p>
            <p class="quote">${creditSample}</p>
          </div>
          ${
            dictionary.changes.length > 0 &&
            html`
              <div class="pair">
                <p>What this server changes, as the license asks:</p>
                <ul class="bullets">
                  ${dictionary.changes.map((change) => html`<li>${change}</li>`)}
                </ul>
              </div>
            `
          }
        </div>
      </section>

      <section class="section" aria-labelledby="faq-title">
        <div class="section-head">
          <h2 id="faq-title">Questions</h2>
        </div>
        <div class="section-body">
          <div class="faq">
            ${faq.map(
              ({ question, answer }) => html`
                <details>
                  <summary>${question}${icon("plus")}</summary>
                  <div><p>${answer}</p></div>
                </details>
              `,
            )}
          </div>
        </div>
      </section>
    </div>
  `;
  return page(
    {
      path,
      title: dictionary.searchTitle,
      description: dictionary.searchDescription,
      section: "dictionary",
      image: {
        path: dictionary.shareImage,
        alt: `${dictionary.name} MCP server: the ${dictionary.language.english} dictionary in your AI assistant`,
      },
      structuredData: [
        serverApplicationData(dictionary, dictionary.searchDescription),
        breadcrumbData([
          { name: "Dictionaries", path: "/" },
          { name: dictionary.name, path },
        ]),
        faqData(faq),
      ],
    },
    body,
  );
}

export const DICTIONARY_PAGES = new Map(
  DICTIONARIES.filter(isLive).map((dictionary) => [pagePath(dictionary), dictionary]),
);
