import { LOOKUPS_PER_MINUTE } from "../rate-limit";
import type { SiteDictionary } from "./catalog";
import { type Html, html } from "./html";
import { icon } from "./icons";

export const LIMIT_SENTENCE = `Each IP address can make ${LOOKUPS_PER_MINUTE} lookups a minute.`;

export interface ExampleAnswer {
  question: string;
  toolText: string;
  entry: Html;
}

const SONAVEEB_EXAMPLE: ExampleAnswer = {
  question: "What does “majas” mean?",
  toolText: `## maja

"majas" is singular inessive (ainsuse seesütlev) of maja.

1. hoone inimestele elamiseks, töötamiseks, nende teenindamiseks vms
   Labels: noun, A1
   Examples: Kodumaja. | Palkmaja. | Maja taga on kuur ja garaaž. | Elame ühes majas.
   Translations: en: house, building; fr: maison, immeuble, bâtiment; ru: дом, домик; uk: будинок, дім, хата

1.1. (ühes hoones elava pere, majaliste, majapidamise kohta)
   Labels: noun
   Examples: Alarm ehmatas terve maja üles. | Neil on alailma puudus majas.
   Translations: ru: дом

1.2. (restorani vms asutuse, selle töötajate kohta)
   Labels: noun
   Examples: Suupisted veini kõrvale on maja poolt.
   Translations: en: house; fr: maison, établissement; ru: дом; uk: будинок

…

Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0. https://sonaveeb.ee/search/unif/dlall/dsall/maja (retrieved 2026-12-06)`,
  entry: html`
    <p class="headword" lang="et">maja</p>
    <p class="gram">
      <i>noun</i> · A1 · <span lang="et">majas</span> is the singular inessive (<span lang="et"
        >ainsuse seesütlev</span
      >)
    </p>
    <ol>
      <li>
        <b>1.</b>
        <div>
          <span lang="et">hoone inimestele elamiseks, töötamiseks, nende teenindamiseks vms</span>
          <div class="ex" lang="et">Maja taga on kuur ja garaaž. Elame ühes majas.</div>
          <div class="tr">
            en <span>house, building</span> · uk <span lang="uk">будинок, дім</span>
          </div>
        </div>
      </li>
      <li>
        <b>1.2.</b>
        <div>
          <span lang="et">restorani vms asutuse, selle töötajate kohta</span>
          <div class="ex" lang="et">Suupisted veini kõrvale on maja poolt.</div>
          <div class="tr">
            en <span>house</span> · fr <span lang="fr">maison, établissement</span>
          </div>
        </div>
      </li>
    </ol>
  `,
};

const EXAMPLES = new Map<string, ExampleAnswer>([["et", SONAVEEB_EXAMPLE]]);

export function exampleFor(dictionary: SiteDictionary): ExampleAnswer | undefined {
  return EXAMPLES.get(dictionary.slug);
}

export function exampleCard(dictionary: SiteDictionary, example: ExampleAnswer): Html {
  return html`
    <figure class="plate entry" aria-label="Example answer from ${dictionary.name}">
      <p class="ask">Asked: ${example.question}</p>
      ${example.entry}
      <figcaption class="src">
        ${dictionary.creditLine} Shortened from a real <code>lookup_word</code> answer recorded on 6
        December 2026.
      </figcaption>
    </figure>
  `;
}

export interface ClientGuide {
  id: string;
  name: string;
  logo: string;
  plans: string | Html;
  steps: Html[];
  snippet?: { label: string; code: string };
}

export function clientGuides(dictionary: SiteDictionary, endpoint: string): ClientGuide[] {
  const name = dictionary.serverName;
  return [
    {
      id: "claude",
      name: "Claude",
      logo: "/clients/claude.svg",
      plans:
        "Claude on the web and desktop. Free plans allow one custom connector. On Team and Enterprise plans, an owner adds it first.",
      steps: [
        html`Open <b>Customize</b> → <b>Connectors</b>.`,
        html`Choose <b>Add</b>, then <b>Add custom connector</b>.`,
        html`Paste the URL and choose <b>Continue</b>.`,
        html`Under <b>Sign-in method</b>, choose <b>No sign-in</b>, then <b>Add</b>.`,
        html`In a chat, open <b>+</b> → <b>Connectors</b> and turn on ${dictionary.name}.`,
      ],
    },
    {
      id: "chatgpt",
      name: "ChatGPT",
      logo: "/clients/chatgpt.svg",
      plans:
        "ChatGPT on the web, on Pro, Business, Enterprise and Edu plans. On Business, an admin adds it.",
      steps: [
        html`Open <b>Plugins</b> and choose <b>+</b> → <b>Add custom MCP server</b>.`,
        html`Name it ${dictionary.name}. Under <b>Connection</b>, paste the URL as the server URL.`,
        html`Set authentication to <b>No authentication</b>.`,
        html`Tick <b>I understand and want to continue</b> and choose <b>Create as a plugin</b>.`,
        html`Install it from your plugins.`,
      ],
    },
    {
      id: "vscode",
      name: "VS Code",
      logo: "/clients/vscode.svg",
      plans: "VS Code with GitHub Copilot in agent mode.",
      steps: [
        html`Run <b>MCP: Add Server</b> from the Command Palette.`,
        html`Choose <b>HTTP</b>, paste the URL and name the server <code>${name}</code>.`,
        html`Or add it to <code>.vscode/mcp.json</code> in your workspace:`,
      ],
      snippet: {
        label: ".vscode/mcp.json",
        code: JSON.stringify({ servers: { [name]: { type: "http", url: endpoint } } }, null, 2),
      },
    },
    {
      id: "grok-build",
      name: "Grok Build",
      logo: "/clients/grok-build.svg",
      plans: "Grok Build, formerly Cursor. It reads the same mcp.json files Cursor did.",
      steps: [
        html`Open <code>~/.cursor/mcp.json</code> for every project, or
          <code>.cursor/mcp.json</code> for one.`,
        html`Add the server under <code>mcpServers</code> and save the file:`,
      ],
      snippet: {
        label: "mcp.json",
        code: JSON.stringify({ mcpServers: { [name]: { url: endpoint } } }, null, 2),
      },
    },
    {
      id: "claude-code",
      name: "Claude Code",
      logo: "/clients/claude-code.svg",
      plans: html`Add <code>--scope user</code> to use it in every project.`,
      steps: [html`Run this in a terminal:`],
      snippet: {
        label: "Terminal",
        code: `claude mcp add --transport http ${name} ${endpoint}`,
      },
    },
  ];
}

export function guidePanel(guide: ClientGuide, level: "h2" | "h3"): Html {
  const titleId = `guide-${guide.id}-title`;
  const heading =
    level === "h2"
      ? html`<h2 id="${titleId}">${guide.name}</h2>`
      : html`<h3 id="${titleId}">${guide.name}</h3>`;
  return html`
    <section class="plate guide" id="guide-${guide.id}" aria-labelledby="${titleId}">
      <div class="guide-head">
        <img class="logo" src="${guide.logo}" alt="" width="28" height="28" />${heading}
      </div>
      <p class="plan">${guide.plans}</p>
      <ol class="ui-steps">
        ${guide.steps.map((step) => html`<li><span>${step}</span></li>`)}
      </ol>
      ${
        guide.snippet &&
        html`<figure class="snippet">
          <figcaption>${guide.snippet.label}</figcaption>
          <pre><code>${guide.snippet.code}</code></pre>
        </figure>`
      }
    </section>
  `;
}

export function clientPicker(guides: ClientGuide[]): Html {
  return html`
    <div class="picker" data-picker>
      <div class="picker-tabs" role="tablist" aria-label="Your assistant" hidden>
        ${guides.map(
          (guide) => html`
            <button
              type="button"
              role="tab"
              id="tab-${guide.id}"
              aria-controls="guide-${guide.id}"
              aria-selected="false"
              tabindex="-1"
            >
              <img class="logo" src="${guide.logo}" alt="" width="26" height="26" />${guide.name}
              <svg class="icon check" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </button>
          `,
        )}
      </div>
      <div class="guides">${guides.map((guide) => guidePanel(guide, "h3"))}</div>
    </div>
  `;
}

export function endpointField(endpoint: string, id: string): Html {
  return html`
    <div class="endpoint">
      <input
        id="${id}"
        type="text"
        readonly
        value="${endpoint}"
        aria-label="Server URL"
        aria-describedby="${id}-state"
        spellcheck="false"
      />
      <button class="button primary" type="button" data-copy="${id}" hidden>
        ${icon("copy")}Copy URL
      </button>
    </div>
    <p class="copy-state" id="${id}-state" role="status"></p>
  `;
}

export function statusChip(dictionary: SiteDictionary): Html {
  return dictionary.status === "early-access"
    ? html`<span class="chip live">${icon("live")}Early access</span>`
    : html`<span class="chip">${icon("clock")}In progress</span>`;
}
