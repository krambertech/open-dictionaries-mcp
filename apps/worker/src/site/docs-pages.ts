import { ENTRY_TTL_SECONDS, NO_ENTRY_TTL_SECONDS } from "../cache";
import {
  DICTIONARIES,
  endpointPath,
  ISSUES_URL,
  pagePath,
  REPOSITORY_URL,
  SONAVEEB,
} from "./catalog";
import { clientGuides, exampleFor, guidePanel, LIMIT_SENTENCE } from "./content";
import { LOOKUPS_PER_MINUTE } from "../rate-limit";
import { type Html, html } from "./html";
import { page } from "./layout";
import { articleData, breadcrumbData } from "./seo";

interface DocsPage {
  path: string;
  label: string;
  title: string;
  description: string;
  render: (origin: string) => Html;
}

const UPDATED = "6 December 2026";

function overview(origin: string): Html {
  return html`
    <h1>Documentation</h1>
    <p class="lede">
      Open Dictionaries serves open dictionaries as remote MCP servers. Each dictionary has its own
      endpoint. Your assistant connects to it over Streamable HTTP and calls its tools when it needs
      a word.
    </p>

    <h2 id="endpoints">Endpoints</h2>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Dictionary</th>
            <th scope="col">Language</th>
            <th scope="col">Server URL</th>
          </tr>
        </thead>
        <tbody>
          ${DICTIONARIES.map(
            (dictionary) => html`
              <tr>
                <td>
                  ${
                    dictionary.status === "in-progress"
                      ? dictionary.name
                      : html`<a href="${pagePath(dictionary)}">${dictionary.name}</a>`
                  }
                </td>
                <td>${dictionary.language.english}</td>
                <td>
                  ${
                    dictionary.status === "in-progress"
                      ? html`<span class="muted">In progress</span>`
                      : html`<code>${origin}${endpointPath(dictionary)}</code>`
                  }
                </td>
              </tr>
            `,
          )}
        </tbody>
      </table>
    </div>

    <h2 id="what-is-mcp">What MCP is</h2>
    <p>
      The Model Context Protocol (MCP) is an open standard that lets AI assistants call tools on
      other servers. A dictionary server offers tools such as <code>lookup_word</code>. When you ask
      about a word, the assistant calls the tool, reads the dictionary's answer and writes its reply
      from it.
    </p>

    <h2 id="lookup">What happens in a lookup</h2>
    <ol>
      <li>Your assistant sends the word, in any form, to the dictionary's endpoint.</li>
      <li>
        The server finds the base word, fetches the entry from the dictionary's own API and keeps
        only what the dictionary publishes.
      </li>
      <li>
        It answers with plain text for the model and structured JSON for clients that show cards,
        ending with the dictionary's credit line.
      </li>
    </ol>

    <h2 id="limits">Limits</h2>
    <ul>
      <li>${LIMIT_SENTENCE}</li>
      <li>
        Answers are cached for up to ${ENTRY_TTL_SECONDS / 86_400} days, so an edit in the
        dictionary can take that long to appear. The answer's source line shows when it was
        retrieved.
      </li>
      <li>The service is in early access. Endpoints are stable, but tools may be added.</li>
    </ul>

    <h2 id="help">Problems and requests</h2>
    <p>
      Report a wrong answer, a broken setup step or a dictionary you would like added in
      <a href="${ISSUES_URL}">GitHub issues</a>. The source code is at
      <a href="${REPOSITORY_URL}">github.com/krambertech/open-dictionaries-mcp</a>.
    </p>
  `;
}

function setup(origin: string): Html {
  const endpoint = `${origin}${endpointPath(SONAVEEB)}`;
  return html`
    <h1>Set up</h1>
    <p class="lede">
      Add a dictionary to your assistant by its server URL. No sign-in is needed. The steps below
      use Sõnaveeb's URL, <code>${endpoint}</code>. For another dictionary, use the URL on its page.
    </p>
    <div class="guides">
      ${clientGuides(SONAVEEB, endpoint).map((guide) => guidePanel(guide, "h2"))}
    </div>
    <h2 id="other">Other MCP clients</h2>
    <p>
      Any client that supports remote MCP servers over Streamable HTTP works. Give it the server URL
      and no authentication. The server is stateless, so it needs no session settings.
    </p>
    <h2 id="check">Check that it works</h2>
    <p>
      Start a new chat and ask “What does majas mean? Use Sõnaveeb.” The answer should name maja and
      end with a line that starts with “Source: EKI ühendsõnastik”. If the assistant answers without
      it, check that the connector is turned on for the chat.
    </p>
  `;
}

function tools(): Html {
  return html`
    <h1>Tools</h1>
    <p class="lede">
      Every tool is read-only and carries <code>readOnlyHint: true</code> and
      <code>openWorldHint: true</code>. An answer that finds a word is Markdown text that ends with
      the source line, plus structured content for clients that render it. A word with no entry gets
      one sentence that says so, and an error says what went wrong.
    </p>

    <h2 id="lookup_word"><code>lookup_word</code></h2>
    <p>
      Finds every published sense of a word. Accepts any form: an inflected form such as “majas”
      returns its base word maja and names the form.
    </p>
    <h3>Input</h3>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">Type</th>
            <th scope="col">Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>query</code></td>
            <td>string, 1–100 characters</td>
            <td>The word in any form. Leading and trailing spaces are removed.</td>
          </tr>
          <tr>
            <td><code>level</code></td>
            <td><code>"full"</code> or <code>"learner"</code></td>
            <td>
              Defaults to <code>"full"</code>. <code>"learner"</code> returns only the senses and
              examples the dictionary writes for language learners.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <h3>Structured content</h3>
    <p>
      <code>{ query, level, entries }</code>. Each entry is one headword with its homonym number:
    </p>
    <ul>
      <li><code>id</code>, <code>headword</code>, <code>homonym</code>, <code>language</code></li>
      <li>
        <code>matchedForm</code>: <code>{ form, label }</code> when the query was an inflected form
      </li>
      <li>
        <code>senses</code>: <code>number</code>, <code>definitions</code>,
        <code>partOfSpeech</code>, <code>register</code>, <code>proficiency</code> (CEFR),
        <code>examples</code>, <code>synonyms</code>, <code>translations</code>
      </li>
      <li>
        <code>source</code>: <code>name</code>, <code>publisher</code>, <code>dataset</code>,
        <code>system</code>, <code>license</code>, <code>url</code>, <code>retrievedAt</code>
      </li>
    </ul>
    <h3>Example text result</h3>
    <pre><code lang="et">${exampleFor(SONAVEEB)?.toolText}</code></pre>
    <h3>When there is no answer</h3>
    <ul>
      <li>
        No entry: the text says so, for example “Sõnaveeb has no Estonian entry for "tere".” It is
        not an error.
      </li>
      <li>Too many lookups: an error result. ${LIMIT_SENTENCE}</li>
      <li>The dictionary's API is down: an error result naming the HTTP status.</li>
    </ul>

    <h2 id="planned">Planned tools</h2>
    <ul>
      <li>
        <code>get_word_forms</code>: the full paradigm of a word, with Estonian and English case
        names.
      </li>
      <li>
        <code>search_words</code>: up to 50 headwords matching a pattern with <code>*</code> and
        <code>?</code>.
      </li>
    </ul>
  `;
}

function data(): Html {
  return html`
    <h1>Data and licenses</h1>
    <p class="lede">
      The code is MIT. The dictionary data is not: each source keeps its own license, and this
      service shows only what the source publishes, with credit.
    </p>

    <h2 id="sonaveeb">Sõnaveeb (Estonian)</h2>
    <dl>
      <dt>Publisher</dt>
      <dd><a href="https://eki.ee">Eesti Keele Instituut (EKI)</a></dd>
      <dt>Dataset</dt>
      <dd lang="et">EKI ühendsõnastik 2026, dataset code <code>eki</code></dd>
      <dt>Access</dt>
      <dd>Ekilex API, with the project's own API key</dd>
      <dt>License</dt>
      <dd>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, commercial use allowed
        (<a href="https://sonaveeb.ee/regulations">Sõnaveeb terms</a>)
      </dd>
      <dt>Endpoint</dt>
      <dd><code>/et/mcp</code></dd>
    </dl>
    <h3>Credit line</h3>
    <p>Each answer that finds an entry ends with:</p>
    <pre><code>Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0. &lt;link to the word&gt; (retrieved &lt;date&gt;)</code></pre>
    <h3>What this service changes</h3>
    <ul>
      <li>
        Keeps only what Sõnaveeb publishes, using the publication flags on each sense, example and
        translation.
      </li>
      <li>Leaves out collocations, etymology, notes and images.</li>
      <li>Reformats entries as plain text and structured JSON.</li>
      <li>
        Adds English names for parts of speech and grammatical cases next to the Estonian ones.
      </li>
    </ul>
    <h3>Not included</h3>
    <p>
      Specialist dictionaries and term bases in Ekilex have their own owners and terms. Only the EKI
      combined dictionary is served.
    </p>

    <h2 id="ordbokene">Bokmålsordboka and Nynorskordboka (Norwegian)</h2>
    <dl>
      <dt>Publisher</dt>
      <dd>
        <a href="https://ordbokene.no">Universitetet i Bergen og Språkrådet</a>, who own the
        dictionaries jointly
      </dd>
      <dt>Datasets</dt>
      <dd>Bokmålsordboka and Nynorskordboka</dd>
      <dt>Access</dt>
      <dd>Ordbøkene API at <code>ord.uib.no</code>, open, with no key</dd>
      <dt>License</dt>
      <dd>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, commercial use
        allowed, API data included (<a href="https://ordbokene.no/nob/about/open-data"
          >Ordbøkene open data</a
        >)
      </dd>
      <dt>Endpoints</dt>
      <dd><code>/nb/mcp</code> and <code>/nn/mcp</code></dd>
    </dl>
    <h3>Credit line</h3>
    <p>Each answer that finds an entry ends with:</p>
    <pre><code>Source: Bokmålsordboka, Universitetet i Bergen og Språkrådet, via ordbøkene.no. CC BY 4.0. &lt;link to the article&gt; (retrieved &lt;date&gt;)</code></pre>
    <p>Nynorskordboka answers name Nynorskordboka.</p>
    <h3>What this service changes</h3>
    <ul>
      <li>Shows explanations, examples and compounds, numbered as ordbokene.no numbers them.</li>
      <li>
        Expands the dictionary's abbreviations and writes superscripts and fractions as plain
        characters.
      </li>
      <li>Adds English names for parts of speech, genders and inflected forms.</li>
      <li>Reformats entries as plain text and structured JSON.</li>
    </ul>
    <h3>Not included</h3>
    <p>
      Fixed expressions, etymology, pronunciation and inflection tables. Ordbøkene has no learner
      edition, so the learner level returns the same senses as the full level.
    </p>

    <h2 id="jmdict">JMdict (Japanese)</h2>
    <p>
      Not live yet. The endpoint is built and its page arrives when it goes live. JMdict and
      KANJIDIC2 are the property of the Electronic Dictionary Research and Development Group and are
      used in conformance with the
      <a href="https://www.edrdg.org/edrdg/licence.html">Group's licence</a>.
    </p>
    <dl>
      <dt>Publisher</dt>
      <dd>
        <a href="https://www.edrdg.org">Electronic Dictionary Research and Development Group</a>
        (EDRDG)
      </dd>
      <dt>Dataset</dt>
      <dd>JMdict_e, the Japanese–English part of JMdict</dd>
      <dt>Access</dt>
      <dd>
        EDRDG's bulk download, loaded into a database and refreshed weekly, as the licence asks for
        at least monthly
      </dd>
      <dt>License</dt>
      <dd>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, commercial use
        allowed. Answers stay under the same license.
      </dd>
      <dt>Project</dt>
      <dd>
        <a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project"
          >JMdict-EDICT Dictionary Project</a
        >
      </dd>
      <dt>Endpoint</dt>
      <dd><code>/ja/mcp</code></dd>
    </dl>
    <h3>Credit line</h3>
    <p>
      Each answer ends with EDRDG's acknowledgement, the release date, the license and a link to the
      word on WWWJDIC.
    </p>
    <h3>What this service changes</h3>
    <ul>
      <li>Leaves out search-only forms from answers, but still finds a word by them.</li>
      <li>
        Converts JMdict's entity codes, such as <code>v1</code>, into labels from its own DTD.
      </li>
      <li>Leaves out cross-references, antonyms and loanword sources for now.</li>
      <li>Marks literal, figurative and trademark glosses in brackets after the gloss.</li>
      <li>Reformats entries as plain text and structured JSON.</li>
    </ul>
    <h3>Not included</h3>
    <p>
      Glosses in languages other than English, which have their own copyright holders, and the
      separate ENAMDICT file. Look words up in their dictionary form, such as
      <span lang="ja">食べる</span>; inflected forms such as <span lang="ja">食べた</span> are not
      matched yet.
    </p>
    <h3>KANJIDIC2</h3>
    <p>
      The same endpoint answers questions about a single kanji with the
      <code>lookup_kanji</code> tool, from
      <a href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project">KANJIDIC2</a>. It is under the
      same licence, loaded into the same database and refreshed with JMdict. Each kanji ends with
      its own credit line and a link to it on WWWJDIC. Answers give Japanese readings, English
      meanings, stroke count, school grade, the JLPT level from the test used before 2010 and
      frequency. They leave out SKIP codes and other material whose authors keep their own
      copyright, meanings in other languages, and readings in Chinese, Korean and Vietnamese.
    </p>

    <h2 id="wikislownik">Wikisłownik (Polish)</h2>
    <p>Not live yet. The endpoint is built and its page arrives when it goes live.</p>
    <dl>
      <dt>Publisher</dt>
      <dd>
        <a href="https://pl.wiktionary.org">Wikisłownik</a> contributors, hosted by the Wikimedia
        Foundation
      </dd>
      <dt>Dataset</dt>
      <dd>
        The Polish entries of the
        <a href="https://kaikki.org/plwiktionary/">Kaikki.org</a> wiktextract extraction of
        Wikisłownik
      </dd>
      <dt>Access</dt>
      <dd>Kaikki.org's bulk download, loaded into a database and refreshed monthly</dd>
      <dt>License</dt>
      <dd>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, commercial use
        allowed. Answers stay under the same license.
      </dd>
      <dt>Endpoint</dt>
      <dd><code>/pl/mcp</code></dd>
    </dl>
    <h3>Credit line</h3>
    <p>
      Each answer ends with the dump date, the Wikisłownik contributors, the license, a link to the
      word on pl.wiktionary.org and a pointer to the page history for its authors.
    </p>
    <h3>What this service changes</h3>
    <ul>
      <li>Keeps only the Polish section of each page.</li>
      <li>
        Reformats entries as plain text and structured JSON, with English names for parts of speech
        and grammatical tags.
      </li>
      <li>Assigns each synonym and translation to the senses it belongs to.</li>
      <li>Shows each usage note once per entry and appends the citation to quoted examples.</li>
    </ul>
    <h3>Not included</h3>
    <p>
      Pronunciation, audio, etymology, related words, proverbs, images and inflection tables, and
      translations other than English, German, French, Spanish, Italian, Ukrainian, Russian and
      Czech.
    </p>

    <h2 id="lexin">Lexin (Swedish)</h2>
    <p>Not live yet. The endpoint is built and its page arrives when it goes live.</p>
    <dl>
      <dt>Publisher</dt>
      <dd>
        <a href="https://www.isof.se">Institutet för språk och folkminnen</a> (Isof). Lexin is run
        by Isof and KTH.
      </dd>
      <dt>Dataset</dt>
      <dd>
        <a href="https://lexin.nada.kth.se/lexin/">Lexin</a>: Svenska ord, 4th version, revised at
        Göteborgs universitet for Isof
      </dd>
      <dt>Access</dt>
      <dd>Isof's bulk download, loaded into a database</dd>
      <dt>License</dt>
      <dd>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, commercial use allowed
      </dd>
      <dt>Endpoint</dt>
      <dd><code>/sv/mcp</code></dd>
    </dl>
    <h3>Credit line</h3>
    <p>
      Each answer ends with the file's date, Isof, the license and a link to the word on Lexin's
      website.
    </p>
    <h3>What this service changes</h3>
    <ul>
      <li>Numbers each sub-sense under its sense, as 1.1 and 2.1.</li>
      <li>Uses Lexin's description of a word as its definition when a sense has none.</li>
      <li>Turns an entry that only points to another word into a form of that word.</li>
      <li>Reformats entries as plain text and structured JSON.</li>
    </ul>
    <h3>Not included</h3>
    <p>
      Pronunciation audio, pictures, animations, theme links and frequency ranks. Lexin is written
      for learners, so the learner level returns the same senses as the full level.
    </p>

    <h2 id="cedict">CC-CEDICT (Chinese)</h2>
    <p>
      Not live yet. The endpoint is built and its page arrives when it goes live. CC-CEDICT is
      published by MDBG and continues CEDICT by Paul Andrew Denisowski.
    </p>
    <dl>
      <dt>Publisher</dt>
      <dd>
        <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict">MDBG</a> and the CC-CEDICT
        editors
      </dd>
      <dt>Dataset</dt>
      <dd>CC-CEDICT, Chinese–English, simplified and traditional forms with Mandarin pinyin</dd>
      <dt>Access</dt>
      <dd>
        MDBG's export, downloaded in a browser and loaded by hand, because mdbg.net does not allow
        scripted access
      </dd>
      <dt>License</dt>
      <dd>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, commercial use
        allowed. Answers stay under the same license.
      </dd>
      <dt>Endpoint</dt>
      <dd><code>/zh/mcp</code></dd>
    </dl>
    <h3>Credit line</h3>
    <p>
      Each answer ends with the release date, MDBG and the CC-CEDICT editors, the license, a link to
      the word on mdbg.net and the CEDICT credit.
    </p>
    <h3>What this service changes</h3>
    <ul>
      <li>Shows pinyin with tone marks and keeps the numbered pinyin as a label.</li>
      <li>Makes each definition a numbered sense, in the file's order.</li>
      <li>Moves classifier lists into the notes of the sense they belong to.</li>
      <li>Shows a Taiwan pronunciation as a second reading.</li>
      <li>Reformats entries as plain text and structured JSON, with the simplified form first.</li>
    </ul>
    <h3>Not included</h3>
    <p>
      Nothing in the file is left out. CC-CEDICT has no frequency data, examples or parts of speech.
      Look words up in simplified or traditional characters, or in pinyin with or without tones.
    </p>

    <h2 id="wiktionary">Wiktionnaire, German Wiktionary and Wikcionario</h2>
    <p>
      Not live yet. The endpoints are built and their pages arrive when they go live. Each is the
      native-language edition of Wiktionary for its language, served by one shared adapter.
    </p>
    <dl>
      <dt>Publisher</dt>
      <dd>
        The contributors to <a href="https://fr.wiktionary.org">Wiktionnaire</a>,
        <a href="https://de.wiktionary.org">German Wiktionary</a> and
        <a href="https://es.wiktionary.org">Wikcionario</a>, hosted by the Wikimedia Foundation
      </dd>
      <dt>Dataset</dt>
      <dd>
        Each edition's entries in its own language, from the
        <a href="https://kaikki.org">Kaikki.org</a> wiktextract extraction
      </dd>
      <dt>Access</dt>
      <dd>
        Kaikki.org's bulk download, loaded into one database per edition and refreshed monthly
      </dd>
      <dt>License</dt>
      <dd>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, commercial use
        allowed. Answers stay under the same license.
      </dd>
      <dt>Endpoints</dt>
      <dd><code>/fr/mcp</code>, <code>/de/mcp</code> and <code>/es/mcp</code></dd>
    </dl>
    <h3>Credit line</h3>
    <p>
      Each answer ends with the edition, the dump date, its contributors, the license, a link to the
      word on the edition's website and a pointer to the page history for its authors.
    </p>
    <h3>What this service changes</h3>
    <ul>
      <li>Keeps only the words in the edition's own language.</li>
      <li>Serves each section of a page, such as one part of speech, as its own entry.</li>
      <li>
        Finds a headword from its inflected forms, so <span lang="fr">mangeons</span> finds
        <span lang="fr">manger</span> and <span lang="de">ging</span> finds
        <span lang="de">gehen</span>.
      </li>
      <li>Assigns each synonym and translation to the senses it belongs to.</li>
      <li>
        Reformats entries as plain text and structured JSON, with English names for parts of speech
        and grammatical tags.
      </li>
    </ul>
    <h3>Not included</h3>
    <p>
      Pronunciation, audio, etymology, related words, idioms, images and inflection tables, and
      translations other than English, German, French, Spanish, Italian, Ukrainian, Russian and
      Czech.
    </p>

    <h2 id="site">This website</h2>
    <p>
      Headings are set in Source Serif 4 by Adobe, under the
      <a href="/fonts/OFL.txt">SIL Open Font License 1.1</a>. Body text uses your system's font. The
      dictionary icons are drawn for this project from Source Serif 4 and Noto Serif JP letters and
      characters. They are not the publishers' logos. Assistant logos belong to their owners and
      only show which app a setup guide is for.
    </p>
  `;
}

function privacy(): Html {
  return html`
    <h1>Privacy</h1>
    <p class="lede">
      The service has no accounts, sets no cookies and loads no analytics. This page says what
      happens to the words you look up.
    </p>

    <h2 id="lookups">Your lookups</h2>
    <ul>
      <li>
        Your assistant sends the word it wants to look up. The server sends that word, and nothing
        about you, to the dictionary's API.
      </li>
      <li>
        Answers are cached by word for up to ${ENTRY_TTL_SECONDS / 86_400} days, and words with no
        entry for ${NO_ENTRY_TTL_SECONDS / 3_600} hours. The cache stores the word and the answer,
        not who asked.
      </li>
      <li>
        The word travels in the body of the request. Request logs do not record request bodies, so
        they do not contain the words you look up.
      </li>
    </ul>

    <h2 id="network">Network data</h2>
    <p>
      The service runs on Cloudflare Workers. Cloudflare handles each request, including your IP
      address, under the
      <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a>. The server
      counts lookups by IP address for the rate limit of ${LOOKUPS_PER_MINUTE} a minute. Cloudflare
      Workers Logs keep a record of each request for monitoring: the time, the address and status,
      and the metadata Cloudflare attaches, such as your IP address, browser or client name, and
      approximate location.
    </p>

    <h2 id="assistants">Your assistant</h2>
    <p>
      What you type stays in your assistant. Claude, ChatGPT, VS Code and Grok Build decide what to
      send to this server, and their own privacy policies cover your conversations.
    </p>

    <h2 id="contact">Contact</h2>
    <p>Questions about privacy go to <a href="${ISSUES_URL}">GitHub issues</a>.</p>
    <p class="updated">Last updated ${UPDATED}.</p>
  `;
}

export const DOCS_PAGES: DocsPage[] = [
  {
    path: "/docs",
    label: "Overview",
    title: "Documentation · Open Dictionaries",
    description:
      "How Open Dictionaries works: endpoints, what happens in a lookup, limits and where to report problems.",
    render: overview,
  },
  {
    path: "/docs/setup",
    label: "Set up",
    title:
      "Set up a dictionary MCP server in Claude, ChatGPT, VS Code and Grok Build · Open Dictionaries",
    description:
      "Step-by-step setup for adding a dictionary MCP server to Claude, ChatGPT, VS Code, Grok Build and Claude Code. No sign-in needed.",
    render: setup,
  },
  {
    path: "/docs/tools",
    label: "Tools",
    title: "Tool reference: lookup_word · Open Dictionaries",
    description:
      "Inputs, outputs and errors of the lookup_word MCP tool, with a real example answer from Sõnaveeb.",
    render: () => tools(),
  },
  {
    path: "/docs/data",
    label: "Data and licenses",
    title: "Data and licenses · Open Dictionaries",
    description:
      "Where each dictionary's data comes from, its license, its credit line and what this service changes.",
    render: () => data(),
  },
  {
    path: "/docs/privacy",
    label: "Privacy",
    title: "Privacy · Open Dictionaries",
    description:
      "What happens to the words you look up: no accounts, no cookies, no analytics, and no logging of lookups.",
    render: () => privacy(),
  },
];

function docsNav(current: string): Html {
  return html`
    <nav class="docs-nav" aria-label="Docs pages">
      <p class="label">Docs</p>
      <ul>
        ${DOCS_PAGES.map(
          (doc) =>
            html`<li>
              <a href="${doc.path}" ${doc.path === current && html`aria-current="page"`}
                >${doc.label}</a
              >
            </li>`,
        )}
      </ul>
    </nav>
  `;
}

function pager(index: number): Html {
  const previous = DOCS_PAGES[index - 1];
  const next = DOCS_PAGES[index + 1];
  return html`
    <nav class="next" aria-label="Previous and next">
      ${previous && html`<a href="${previous.path}"><small>Previous</small>${previous.label}</a>`}
      ${next && html`<a href="${next.path}"><small>Next</small>${next.label}</a>`}
    </nav>
  `;
}

export function docsPage(path: string, origin: string): string | undefined {
  const index = DOCS_PAGES.findIndex((doc) => doc.path === path);
  const doc = DOCS_PAGES[index];
  if (!doc) return undefined;
  const trail = [{ name: "Docs", path: "/docs" }];
  if (doc.path !== "/docs") trail.push({ name: doc.label, path: doc.path });
  const body = html`
    <div class="wrap docs">
      ${docsNav(doc.path)}
      <article class="prose">${doc.render(origin)} ${pager(index)}</article>
    </div>
  `;
  return page(
    {
      path: doc.path,
      title: doc.title,
      description: doc.description,
      section: "docs",
      image: { path: "/og/docs.png", alt: "Open Dictionaries documentation" },
      structuredData: [articleData(doc.path, doc.label, doc.description), breadcrumbData(trail)],
    },
    body,
  );
}
