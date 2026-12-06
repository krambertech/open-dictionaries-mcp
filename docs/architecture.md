# Architecture: open dictionary MCP server, starting with Sõnaveeb

Status: slice 1 built and deployed to `https://dict.lymi.app/et/mcp`, 2026-12-06. The repository is `open-dictionaries-mcp`.

## Summary

The project is one public MCP server for each dictionary, all running in one Cloudflare Worker. Anyone adds a dictionary by pasting its URL, for example `https://dict.lymi.app/et/mcp`, with no account and no API key of their own. The Worker calls the Ekilex API with the project's key, keeps only what Sõnaveeb publishes, and caches the result.

A shared core defines one dictionary-neutral entry format. Each dictionary is an adapter that maps its source data to that format. Tools, text output, and the interactive views are written once against the format, so the second dictionary is mostly one new adapter.

Every tool answers in plain text first. Clients that support MCP Apps (Claude, ChatGPT, VS Code, Cursor, Goose) also render a word card or a paradigm table.

## Goals and non-goals

Goals for v1:

- A person adds the server by URL and it works, with no sign-in.
- Answers carry EKI's data accurately, with the attribution CC BY 4.0 requires.
- The text output is complete on its own, so text-only clients such as Claude Code lose nothing important.
- Views show a word card and a paradigm table with native-speaker audio.
- Adding a dictionary means writing one adapter, not touching tools or views.

Not in v1:

- Writing to Ekilex. Every tool is read-only.
- Term bases and specialist dictionaries. Their authors hold the copyright, so v1 uses only the EKI combined dictionary.
- Flashcards. That is Lymi's job. The word card can hand a word to the chat, and Lymi's own connector saves it.
- A local stdio package. Possible later from the same code.
- User accounts, history, or personalisation.

## System overview

```mermaid
flowchart LR
  client["MCP client<br/>(Claude, ChatGPT, VS Code)"]
  subgraph worker["Cloudflare Worker: dict"]
    router["router<br/>/ · /et · /et/mcp"]
    handler["createMcpHandler<br/>(stateless, Streamable HTTP)"]
    tools["core tools<br/>lookup_word · get_word_forms · search_words"]
    adapter["adapters/sonaveeb<br/>Ekilex client + normalizer"]
    views["ui:// resources<br/>word-card · forms-table"]
  end
  cache[("Cache API<br/>normalized entries, audio")]
  ekilex["Ekilex API<br/>ekilex.ee/api"]
  audio["Sõnaveeb audio<br/>sonaveeb.ee/files/audio"]

  client -- "POST /et/mcp" --> router
  router -- "MCP request" --> handler
  handler -- "tools/call" --> tools
  handler -- "resources/read" --> views
  tools -- "getEntry, getForms, search" --> adapter
  adapter -- "read and write" --> cache
  adapter -- "GET with ekilex-api-key" --> ekilex
  client -. "view plays GET /et/audio/{file}" .-> router
  router -- "fetch on cache miss" --> audio
```

The Worker holds no state between requests. There are no Durable Objects and no database in v1. The only stored data is the edge cache.

## A lookup, step by step

This is `lookup_word` for the inflected form "majas" ("in the house"), with an empty cache.

```mermaid
sequenceDiagram
  participant C as MCP client
  participant W as Worker (/et/mcp)
  participant K as Cache API
  participant E as Ekilex API

  C->>W: tools/call lookup_word {query: "majas"}
  W->>K: get et:lookup:majas
  K-->>W: miss
  W->>E: GET /api/form/search/majas
  E-->>W: [{wordId: 199880, wordValue: "maja"}]
  W->>E: GET /api/word/details/199880/eki
  E-->>W: WordDetails, 784 KB (lexemes, meanings, usages, collocations)
  W->>W: normalize: keep public items, map to Entry
  W->>K: put et:lookup:majas, et:entry:199880 (7 days)
  W-->>C: text + structuredContent + _meta.ui (word-card)
  C->>W: resources/read ui://dict/word-card
  W-->>C: word-card HTML (static, from the bundle)
```

Form search handles inflected forms and base forms alike. Tested on 2026-12-06: "majas" returns maja, "läksin" returns minema, and "vist" returns both homonyms, so `lookup_word` must expect several word IDs. Words with no paradigm, such as phrases, may not come back from form search. For those, `lookup_word` falls back to `/api/word/search/{word}/eki`. A fixture test covers the fallback; it has not been seen live yet.

## Repository layout

One repository, pnpm workspaces, TypeScript throughout.

```
packages/core        Entry types (zod), tool definitions, text renderer, attribution
packages/views       word-card and forms-table views, built to single HTML files (slice 4)
adapters/sonaveeb    Ekilex client, normalizer, recorded fixtures
adapters/wikislownik Kaikki.org build to SQL, D1 lookup, normalizer, recorded fixtures
adapters/cedict      CC-CEDICT build to SQL, D1 lookup, pinyin keys, recorded fixtures
adapters/lexin       Isof XML build to SQL, D1 lookup, normalizer, recorded fixtures
adapters/wiktionary  one adapter for the French, German and Spanish Wiktionary editions, same pipeline
apps/worker          router, website (src/site), cache, rate limit, wrangler.jsonc
  site-assets        icon and share-card sources, fonts, rendered PNGs and ICO
docs/                this document, dictionary notes, licensing notes
```

`packages/core` knows nothing about Ekilex. `adapters/sonaveeb` knows nothing about MCP. The Worker wires them together. That split is what makes the second dictionary cheap. `no-restricted-imports` overrides in [`.oxlintrc.json`](../.oxlintrc.json) enforce it.

## The shared entry format

Tools and views read only this format. The adapter is the only code that sees Ekilex's shapes. The zod schemas in [`packages/core/src/entry.ts`](../packages/core/src/entry.ts) are the definition; the types come from them.

- An `Entry` is one headword and homonym number, with one or more senses and an `Attribution`.
- A `Sense` carries its number ("1", "1.2"), definitions, part of speech, register labels, CEFR level, examples, synonyms and translations. Definitions are a list because Sõnaveeb keeps a separate learner definition next to the full one.
- `writings` and `readings` list every spelling, the headword included. JMdict fills them with kanji forms and kana readings, CC-CEDICT with simplified and traditional forms and pinyin; Sõnaveeb leaves them empty. Each has its labels, such as "ateji", and `common`, which the adapter derives from the source's frequency tags. `priority` keeps those tags as published, such as `ichi1` and `nf25`, for clients that rank or filter by frequency.
- A reading's `readsWritings` is false when it is not a true reading of the kanji, such as a katakana loanword spelling. Its `appliesTo` names the written forms it belongs to, and is missing when it belongs to all of them.
- A sense's `restrictedTo` limits it to some writings or readings, kept apart because a kanji form and a reading can share their text. `notes` carries the source's remarks on usage. `domains` holds subject labels such as "food, cooking", apart from `register` labels such as "colloquial".
- `matchedForm` is set when the query was an inflected form: "majas" is the singular inessive of maja.
- `Attribution` names the dictionary, publisher, dataset and system ("Ekilex"), the license, a link to the word on the source's own site, and the retrieval date, as EKI's citation format asks. `system` is optional for sources read from a file, and `notice` carries wording a licence requires word for word, such as EDRDG's.
- Collocations are left out of v1. They are 77% of the details payload and would crowd the text answer.

A `FormTable` type for `get_word_forms` arrives with slice 3.

**A kanji is not an `Entry`.** An `Entry` is a word with senses, and every tool, cache key and test assumes that. A kanji has readings by type (on, kun, name), meanings without senses, and facts about the character itself: stroke count, school grade, JLPT level and frequency. Folding that into `Entry` would leave most of its fields empty and give `lookup_word` two kinds of answer. Decided on 2026-12-06: [`packages/core/src/kanji.ts`](../packages/core/src/kanji.ts) defines its own `Kanji` schema, and a `Dictionary` offers kanji through an optional `kanji` lookup. The server lists `lookup_kanji` only on an endpoint whose dictionary has one, so `/et/mcp` and the others keep a single tool.

- `onReadings`, `kunReadings` and `nameReadings` keep the source's notation: katakana for on, hiragana for kun with `.` before okurigana and `-` for an affix.
- `grade` keeps KANJIDIC2's numbers (1 to 6, 8, 9, 10) and the renderer names them, such as "jōyō kanji, taught in secondary school". `oldJlptLevel` is the four-level test used before 2010; no official kanji list exists for N1 to N5, so the field is not mapped to them. `frequencyRank` is the rank by use in newspapers; about 2,500 kanji are ranked, and a tie puts the last at 2,501.
- Each `Kanji` carries its own `Attribution`, linked to that kanji on the source's own site.
- `lookup_kanji` drops whitespace, variation selectors and other invisible characters, composes a character typed with combining marks, and asks the source once for each distinct character left. It does not put a single character in NFC: NFC maps each CJK compatibility ideograph, such as 神 U+FA19, to its unified form, and KANJIDIC2 lists 75 of them as kanji of their own with their own grades. It shows the answers in the order asked, ignores any character the source returns that was not asked for, and lists the rest as missing. A source can answer in any order.

The awkward part is the mapping. Ekilex models a word as lexemes, each linked to a meaning, across many datasets. In v1 a `Sense` is one lexeme from dataset `eki`, with its meaning's definitions attached. The JMdict adapter tested whether this format holds for a language with readings, kanji, and no paradigms. It needed one revision, on 2026-12-06: `writings`, `readings`, sense `restrictedTo`, `notes` and `domains`, and a share-alike license. The JMdict adapter maps its fields this way:

- English glosses go in `definitions`, because they are the meaning a reader looks for, not translations of a definition.
- `misc` and `dial` tags go in `register`, `field` tags in `domains`, and `s_inf` in `notes`. Labels come from the file's own DTD.
- JMdict has no homonym numbers, so `homonym` is the entry's position among the results that share its headword.
- Cross-references, antonyms and loanword sources are left out of the first version.

## Tools

Three read-only tools in v1, and `lookup_kanji` where the dictionary has kanji. Each one has a `title`, `readOnlyHint: true`, and `openWorldHint: true`, which the Claude directory review checks.

| Tool | Input | Returns | View |
|---|---|---|---|
| `lookup_word` | `query`: any form of a word. Optional `level: "learner"`. | All matching entries with senses, examples, translations, and the matched form ("majas" is maja, singular inessive). | word card |
| `get_word_forms` | `entryId` from `lookup_word`, or `word` | The full paradigm with Estonian and English case labels, and audio where EKI has it. | forms table |
| `search_words` | `pattern` with `*` and `?` | Up to 50 headwords with IDs. For "words starting with", rhymes, and spelling checks. | none |
| `lookup_kanji` | `characters`: one or more kanji, up to 20 characters | Each distinct kanji with its readings, meanings, stroke count, grade, old JLPT level and frequency rank, and the characters the source has no entry for. Only on dictionaries that describe kanji. | none |

Every result has three parts:

1. `content`: complete Markdown text, ending with the attribution line. This is what the model reads and what text-only clients show.
2. `structuredContent`: the `Entry` or `FormTable`, for the view.
3. `_meta.ui.resourceUri`: the view to render, when there is one.

Tool descriptions say when to call the tool, in the model's terms: "Use when the user asks what an Estonian word means, or gives an inflected form and wants the base word." Keep them short. The model reads every description on every turn.

Next candidate after v1: `find_estonian_word`, which takes an English or Russian word and returns Estonian headwords through `/api/meaning/search`. It helps learners writing in Estonian. It waits until the first three tools prove out.

## Show only what Sõnaveeb shows

**The normalizer drops everything that Sõnaveeb does not publish.** Ekilex is EKI's editing system, not a publishing API, so its responses carry internal material:

- Items with `public: false`, which are unpublished drafts.
- `forums` on words and meanings, which are lexicographers' internal discussions.
- `createdBy` and `modifiedBy`, which are EKI staff names.
- Datasets other than `eki`, including term bases with their own authors' copyright.

The rule: keep an item only when `public` is true and `wwUnif` is true. In learner mode, require `wwLite` instead. Apply the rule to each item separately, not only to the lexeme. In "maja", sense 1 has `wwLite: true` but most of its example sentences do not, so learner mode shows the sense with fewer examples. Translations carry `lexemePublic` instead, and some are false.

What the real responses showed (2026-12-06, "maja", dataset `eki`):

- Six senses (1, 1.1 to 1.4, and 2). All are public and `wwUnif`. Senses 1 and 1.2 are also `wwLite`, and sense 1 has proficiency level `A1`.
- Translations are in `synonymLangGroups`, not `meaningWords`: Russian, English, French, and Ukrainian. "maja" gives "house" and "building" in English.
- `valuePrese` holds markup such as `<eki-stress>о</eki-stress>` for stress marks. Text output uses `value`. Views may use `valuePrese` after sanitising it.
- Paradigm forms carry `displayForm` with Ekilex's own stress and stem marks ("maja[s", "m`ajja"). The forms table uses `value` and keeps `displayForm` for a later pronunciation hint.
- No `forums` entries came back for "maja", but the field exists on words and meanings, so the normalizer still drops it.

Tests for this rule use recorded responses that contain non-public items, so a regression fails the build.

## Caching and load on EKI

The Worker caches normalized entries, not raw Ekilex responses. Normalized entries are a fraction of the size, so a cache hit costs little CPU. [`apps/worker/src/cache.ts`](../apps/worker/src/cache.ts) wraps any `Dictionary`, so every adapter gets the cache without knowing about it.

- **Where:** the Workers Cache API. It is free and has no write limit. It is per data center, so the first request in each region misses. It does nothing on `workers.dev` hosts, so caching needs the custom domain. KV is the fallback if the hit rate is poor, but its free tier allows only 1,000 writes a day.
- **Keys:** one per lookup: a cache version, the dictionary slug, the level, and the query, under the Worker's own host. The query is trimmed and put in Unicode NFC before both the key and the source lookup, so a decomposed "jää" from a macOS client is the same lookup. Case is kept, because a capitalised word can be a different headword. Raise `CACHE_VERSION` when `Entry` or the publication filter changes, so no stale entry outlives the deploy. A cached answer that no longer parses as `Entry` counts as a miss.
- **Lifetime:** 7 days for a lookup that found entries, 1 day for one that found none. EKI edits continuously, but a week-old definition is fine for this use, and `retrievedAt` shows the date. A lookup that fails with `DictionaryUnavailable` is not cached.
- **Rate limits:** the Workers rate-limiting binding `LOOKUP_LIMITER` caps each client IP at 60 lookups a minute, counted per Cloudflare location. Cache hits count too. Past the limit the tool answers with an error that tells the model to wait a minute. A global cap on Ekilex calls waits for EKI's answer about acceptable load.
- **Identification:** every Ekilex request should send a `User-Agent` with the project name and a contact URL, so EKI can tell the traffic apart and reach the maintainers. Not built yet.

## Wikisłownik: a bulk download served from D1

Wikisłownik has no API to call per lookup. Kaikki.org publishes its wiktextract extraction as one gzipped JSON-lines file (138 MB, all languages). The Polish records are loaded into the D1 database `wikislownik`, bound to the Worker as `WIKISLOWNIK`.

- **Tables.** `entry (id, homonym, body)` holds each Polish record as compact JSON, with forms dropped and translations cut to eight languages. `form (text, id, label)` maps every headword and inflected form to its entries; `label` is empty for the headword and names the form otherwise ("genitive singular or accusative singular"). `meta` holds the dump date. The 2026-10-01 dump gives 126,183 entries, 1.57 million forms and a 227 MB SQLite file. A lookup is one indexed query.
- **Matching.** The query is matched exactly. When nothing matches and the query has capitals, it is matched again in lower case, so a sentence-initial "Psa" finds pies. Headword matches come first, then form matches, at most 10 entries.
- **Build and load.** `pnpm wikislownik:build` streams the file, keeps `lang_code` `pl`, and writes `load.sql` and `swap.sql` to `.wrangler/wikislownik`. It reads the dump date from the Kaikki.org index page. A record that fails the schema, or is too large for one D1 statement, is skipped and named in the build output. `pnpm wikislownik:load [--remote]` runs both files through `wrangler d1 execute`. The load fills and indexes `*_next` tables, and the swap renames them, so a failed load leaves the served tables untouched. D1 may still refuse queries while a large file imports, so expect a few minutes of "unavailable" during each refresh. During the load the database holds two copies, about 450 MB, which fits Workers Paid but not the free plan's 500 MB with JMdict beside it. The load refuses a build under 100,000 entries or more than 5% smaller than the one served.
- **Homonyms and ids.** Wikisłownik numbers each section of a page (1.1, 2.1, …). The homonym is that section number, and the entry id is `wikislownik:<word>:<homonym>`, so ids survive a rebuild.
- **Refresh.** [`.github/workflows/wikislownik.yml`](../.github/workflows/wikislownik.yml) builds and loads monthly. It uses the deploy job's `CLOUDFLARE_API_TOKEN` secret, which needs D1 edit rights, and its `CLOUDFLARE_ACCOUNT_ID` variable.
- **Before the first load** the tables do not exist, the query fails, and the tool reports Wikisłownik as unavailable.

## Lexin: a bulk download served from D1

Lexin has no public API. Isof publishes Svenska ord, Lexin's Swedish dictionary, as one XML file of 28.5 MB with 24,431 articles. The articles with a sense are loaded into the D1 database `lexin`, bound to the Worker as `LEXIN`. [docs/data-sources.md](data-sources.md#lexin-swedish) has the license and what is left out.

- **Tables.** `entry (id, homonym, body)` holds each article as compact JSON, with audio, pictures and ids already dropped. `form (text, id, label, rank)` maps every searchable form to its entries. `meta` holds the file date. The file of 2026-10-01 gives 22,791 entries, 201,027 forms and 18 MB of SQL. The 1,640 articles that only point to another word ("hr, se herr") get no entry of their own. Their word becomes a form of the word they point to, unless that word's article already lists it.
- **Matching.** Each article lists its searchable forms in `Index` elements, and Lexin's own search matches those without a `Type`. The build does the same. A form under the lemma is the headword, an inflected form, a genitive or passive, or a spelling variant; a form under a sense is a compound, or a form of one, listed in that entry. `rank` orders the results: the headword first, then inflected forms, then compounds, each in file order, at most 10 entries. When nothing matches and the query has capitals, it is matched again in lower case.
- **Labels.** The build names each form from the article: "sprang" is past tense of springer, "husets" is genitive definite singular of hus, "akne" is a spelling variant of acne, "AD" is an abbreviation of Arbetsdomstolen, and "hr", known only from its cross-reference article, is another form of herr. A form the article indexes but does not list, such as the comparative "absolutare", is "an inflected form".
- **Homonyms and ids.** Lexin numbers homonyms with `Variant`. The homonym is that number, or 1 when it is empty, or the next free number when two articles share one, and the entry id is `lexin:<headword>:<homonym>`.
- **Build and load.** `pnpm lexin:build` downloads the file, takes the release date from its `Last-Modified` header, and writes `load.sql` and `swap.sql` to `.wrangler/lexin`. `--file <path>` builds from a file already downloaded and dates it by the file's modification time, or by `--release`. An article that does not parse is skipped and named in the build output. `pnpm lexin:load [--remote]` fills and indexes `*_next` tables, then swaps them in, as the Wikisłownik load does. It refuses a build under 20,000 entries or more than 5% smaller than the one served.
- **Refresh.** [`.github/workflows/lexin.yml`](../.github/workflows/lexin.yml) builds and loads monthly, with the deploy job's `CLOUDFLARE_API_TOKEN` secret, which needs D1 edit rights, and its `CLOUDFLARE_ACCOUNT_ID` variable.
- **Before the first load** the tables do not exist, the query fails, and the tool reports Lexin as unavailable. The binding has no `database_id`; create the database with `wrangler d1 create lexin`, or let the first deploy create it, then run the workflow once.

## Wiktionary editions: one adapter, one database each

The French (Wiktionnaire), German and Spanish (Wikcionario) editions of Wiktionary come from the same Kaikki.org extraction as Wikisłownik, in the same shape. `adapters/wiktionary` serves all three. `createWiktionary({ edition, query })` takes the edition code; `EDITIONS` in [`editions.ts`](../adapters/wiktionary/src/editions.ts) holds what differs: the name, the language, the smallest build the load accepts, and how to read a form from the edition's tables.

| Route | Edition | Binding | Database |
|---|---|---|---|
| `/fr/mcp` | Wiktionnaire | `WIKTIONARY_FR` | `wiktionary-fr` |
| `/de/mcp` | German Wiktionary | `WIKTIONARY_DE` | `wiktionary-de` |
| `/es/mcp` | Wikcionario | `WIKTIONARY_ES` | `wiktionary-es` |

- **Tables.** The same `entry`, `form` and `meta` tables as Wikisłownik. A lookup is the same indexed query.
- **Form-of pages.** Most records in these editions are pages for a single inflected form: 1.55 million of 2.1 million French records, 820,000 of 1 million German, 704,000 of 856,000 Spanish. The build stores none of them as entries. It reads each headword's own table first; a form-of page adds a `form` row only when no section of its headword lists that form, so "Bänke" stays with Bank "bench" and not Bank "bank". The label comes from the page's tags, or is "a form" when it has none. Holding the pages until every headword is read takes about 1.7 GB of memory for French.
- **Forms.** Only single-word forms are kept. French and German conjugations carry the subject pronoun ("nous mangeons", "ich gehe"), which the build strips, taking French person and number from it. Spanish reflexive pronouns are stripped too. Compound tenses ("he comido") are left out: half the Spanish form rows were compound tenses, and the participle already finds the verb.
- **Homonyms and ids.** These editions do not number homonyms the way Wikisłownik numbers sections. The homonym is the section's position among the word's sections, and the id is `<slug>:<word>:<homonym>`, such as `wiktionnaire:chat:2`.
- **Matching.** The typed spelling first, then lower case, then a capital first letter ("haus" finds Haus), each also with a typographic apostrophe ("aujourd'hui" finds aujourd’hui).
- **Build and load.** `pnpm wiktionary:build --edition <fr|de|es>` streams the edition's file and writes `load-1.sql`, `load-2.sql` and so on, `swap.sql` and `build.json` to `.wrangler/wiktionary-<code>`, writing statements to disk as it goes. Each load file stays under 200 MB, because local D1 drops a single file of 468 MB; remote imports take up to 5 GB. It splits the file on newlines only: Node's `readline` also breaks lines at U+2029, which appears inside some records. A record too large for one statement keeps fewer examples, then is skipped and named. `pnpm wiktionary:load --edition <code> [--remote]` checks the entry count against the edition's minimum and the 5% shrink rule, then runs the load files in order and the swap.
- **Size.** Measured on the dumps of October and November 2026: French 566 MB, German 397 MB, Spanish 134 MB as SQLite, with load SQL of 468, 328 and 111 MB in all. D1 allows 10 GB per database and a 5 GB import, so each fits with room for the second copy during a load. [docs/data-sources.md](data-sources.md#wiktionary-editions) has the counts.
- **Refresh.** [`.github/workflows/wiktionary.yml`](../.github/workflows/wiktionary.yml) runs one job per edition, one at a time, on the 6th of each month, after Wikisłownik on the 4th and Lexin on the 5th. A manual run can pick one edition. Each job uses the same `CLOUDFLARE_API_TOKEN` secret and `CLOUDFLARE_ACCOUNT_ID` variable as the deploy job.
- **Before the first load** the tables do not exist and the tool reports the edition as unavailable. The bindings have no `database_id` yet; create each database with `wrangler d1 create wiktionary-<code>` or let the first deploy create it, then run the workflow.

## CPU budget on Workers

**Plan on Workers Paid ($5 a month).** Word details for "maja" are 784 KB, even limited to dataset `eki`. Collocations make up 77% of that, and the API has no way to leave them out. Ekilex answers in about 0.25 s, which costs no CPU, but parsing 784 KB of JSON in a Worker will likely pass the free plan's 10 ms limit on every cache miss. The Paid plan allows 30 seconds. Measured on 2026-12-06 with `wrangler tail`: an uncached lookup takes 21 ms of CPU for "majas" and 22 ms for "läksin". A cache hit skips the parse. Keep `get_word_forms` on the small `/api/paradigm/details` endpoint (10 KB for "maja").

## JMdict: a bulk download served from D1

Status: approved 2026-12-06.

JMdict has no API. EDRDG publishes the whole dictionary as one XML file, rebuilt daily. JMdict_e, the English part, is 10.6 MB gzipped and 63 MB of XML, with 219,396 entries, 234,231 kanji forms and 266,456 readings (release of 2026-12-05). The licence requires the server to update at least once a month.

**Decision: load a prepared index into Cloudflare D1, and refresh it weekly from a scheduled GitHub Actions job.** Kateryna approved D1 with a monthly refresh on 2026-12-06; the schedule is weekly so that one failed run does not breach the licence.

| Option | Why not |
|---|---|
| Bundle the data in the Worker | 63 MB of XML is far past the 10 MB Worker limit. A common-words subset would fit, but drops most of the dictionary and still needs a monthly redeploy. |
| Workers KV, one key per form | About 500,000 keys, and every monthly refresh writes all of them. Exact-match only, so a later `search_words` needs a second index. |
| R2, sharded JSON files | Lookups need a hand-made shard scheme. Nothing gains over a database. |
| Parse the file in a Cron Trigger | The Worker would parse 63 MB and write 700,000 rows inside its CPU limit. A build job outside the Worker is simpler to run and to debug. |

D1 is SQLite, so a lookup is one indexed query, and a later wildcard search is a `GLOB` on the same index. Measured on the 2026-12-05 release: the build takes 1.3 seconds and makes a 79 MB database with 500,687 forms, well inside D1's limits, and a lookup query takes 0.06 ms in local SQLite. The Worker already needs Workers Paid (see the CPU section). A refresh writes about 720,000 rows, so four a month write about 3 million, which the Paid plan's 50 million included row writes cover; the free plan's 100,000 a day would not.

**Tables.** The build writes four tables into the `jmdict` database:

- `entry (seq INTEGER PRIMARY KEY, body TEXT)`: one JMdict entry as compact JSON, in JMdict's own shape. Normalizing into `Entry` happens in the adapter at request time, so the fixture tests cover it.
- `form (text TEXT, seq INTEGER)`, indexed on `text`: every kanji form and reading, search-only forms included, pointing at its entry.
- `kanji (literal TEXT PRIMARY KEY, body TEXT)`: one KANJIDIC2 character as compact JSON, with only the fields this project serves.
- `meta (key TEXT PRIMARY KEY, value TEXT)`: the JMdict release date from the file header and KANJIDIC2's `date_of_creation`, which become `retrievedAt` in each credit line.

**KANJIDIC2 shares the database and the refresh.** It comes from the same publisher under the same licence with the same monthly rule, and it answers on the same endpoint, so it loads into `jmdict` rather than a database of its own. 13,108 kanji add 1.7 MB of SQL to a 66 MB load, and one build and one swap keep the words and the kanji from the same week. A separate database would need a second binding, a second load and a second chance to fall behind the licence. The cost of sharing: if KANJIDIC2 fails to download or comes in under 13,000 kanji, that week's JMdict refresh stops too. The weekly schedule leaves about four tries before either file is a month old, and the failed run's log names the download or the check that stopped it. `lookup_kanji` reads the `kanji` table with one `IN` query for every character asked; see "The shared entry format" for why a kanji is not an `Entry`.

**A lookup.** The adapter takes a small `query(sql, params)` function, the way the Sõnaveeb adapter takes `fetch`, so tests run against SQLite in memory, loaded with the same SQL the build makes from the recorded fixture. The Worker passes a function over its `JMDICT` D1 binding. A lookup matches the query against every kanji form and reading, search-only forms included, and returns up to 10 entries: common words first (JMdict's `news1`, `ichi1`, `spec1`, `spec2` and `gai1` tags), then by the `nf` frequency band. CPU per lookup is a few kilobytes of JSON, well inside 10 ms. `level` has no effect, because JMdict has no learner senses.

**Inflected forms are out of scope for v1.** JMdict lists dictionary forms only, so 食べた finds nothing and the tool says so. A later pull request can add a rule table that maps common verb and adjective forms back to the dictionary form, checked against each entry's part of speech, and returns the result as `matchedForm`.

**Update path.**

1. [`.github/workflows/jmdict.yml`](../.github/workflows/jmdict.yml) refreshes both files at 04:23 UTC every Monday, and by hand from the Actions tab.
2. `pnpm jmdict:build` downloads `JMdict_e.gz` and `kanjidic2.xml.gz` from EDRDG over HTTPS and writes a load file and a swap file of SQL to `.wrangler/jmdict`. Each statement stays near 30 KB (the largest is 31.4 KB), well inside D1's 100 KB limit. A kanji that fails the schema is skipped and named in the build output, so one odd record cannot stop the monthly refresh.
3. `pnpm jmdict:load --remote` refuses a build with fewer than 150,000 entries or 13,000 kanji, or more than 5% fewer of either than the one served. The first load after KANJIDIC2 was added finds no `kanji` table and checks only the floor. It imports the load file into `entry_next`, `form_next`, `kanji_next` and `meta_next`, then runs the swap file, which drops the live tables, renames the new ones and indexes `form`.
4. The job uses the same `CLOUDFLARE_API_TOKEN` secret and `CLOUDFLARE_ACCOUNT_ID` variable as the deploy job. The token needs D1 edit rights.

A remote `--file` import is all or nothing, so a failed import leaves the old data in place. But D1 does not answer queries while an import runs, so `/ja/mcp` answers "unavailable" while the 66 MB import runs, once a week. If that matters, load the rows in batched `--command` calls instead, which do not lock the database, and keep the swap file as it is.

The binding has no `database_id` yet. Create the database with `wrangler d1 create jmdict`, or let the first deploy create it, then add its id to `apps/worker/wrangler.jsonc` and run the workflow once.

Locally, `pnpm jmdict:build` followed by `pnpm jmdict:load` fills the local D1 that `pnpm dev` uses. `pnpm jmdict:build --file <path> --kanjidic-file <path>` builds from files already downloaded.

## CC-CEDICT: a bulk download served from D1

CC-CEDICT has no API. MDBG publishes the whole dictionary as one text file, one line per entry: `學習 学习 [xue2 xi2] /to learn; to study/`. The release of 2026-12-06 has 125,552 entries, 4 MB gzipped. It is loaded into the D1 database `cedict`, bound to the Worker as `CEDICT`, the same way as JMdict and Wikisłownik.

- **Tables.** `entry (id, homonym, length, senses, line)` keeps each line unchanged, with its homonym number, the length of the simplified form and the number of senses. The adapter parses the line at request time, so the fixture tests cover the parsing. `form (text, id, rank)` maps four keys to each entry: the simplified form (rank 0), the traditional form when it differs (rank 1), the pinyin with tones (rank 2) and the pinyin without tones (rank 3), for the main reading and any Taiwan reading. `meta` holds the release date from the file's `#! date=` line. The 2026-12-06 release gives 455,479 forms and a 31 MB SQLite file; the build takes 0.6 seconds.
- **Pinyin keys.** The adapter turns any pinyin into the same key, whether it has tone marks (xué xí), tone numbers (xue2 xi2) or no tones (xuexi), with or without spaces, in any case. Letters become lower case, ü, v and u: become `v`, numerals that stand for themselves are dropped, and the tones are kept in order, without the neutral tone, because tone marks leave it unmarked. A breve (hăo), a common slip for the caron, counts as the third tone. A query with tones, tone 5 included, matches only the pinyin key with tones, so hǎo does not find hào and en5 does not find en4. A query without tones matches every tone. A query with Chinese characters has no pinyin key and matches only the written forms.
- **Order.** Up to 10 entries: simplified matches, then traditional, then pinyin; within those, shorter words first, then the entry with more senses. CC-CEDICT has no frequency data, so the sense count stands in for it: for 行 it puts xíng before háng. It is a weak stand-in for pinyin: "xuexi" lists 血洗 (two senses) before 学习 (one), and "shi4" matches 58 characters, so a common one such as 是 can fall outside the 10. Characters find a word exactly.
- **Homonyms and ids.** A character with several readings has one line per reading. `homonym` is the line's position among lines with the same simplified form, in file order. The entry id is `cedict:<traditional>:<simplified>:<pinyin>`, which is unique in the file and survives a rebuild.
- **Matched form.** A traditional or pinyin match sets `matchedForm`: "學習" is the traditional form of 学习, "xuexi" is the pinyin, without tones, of 学习.
- **Build and load.** `pnpm cedict:build --file <path>` reads `cedict_1_0_ts_utf-8_mdbg.txt.gz`, downloaded from MDBG in a browser, and writes `load.sql` and `swap.sql` to `.wrangler/cedict`. It has no download step, because mdbg.net forbids scripted access. A line it cannot read is skipped and named in the build output. `pnpm cedict:load [--remote]` refuses a build under 100,000 entries or more than 5% smaller than the one served, fills `*_next` tables, then swaps them in and indexes `form`. The index is built after the swap, as for JMdict, so a reload of the same release never drops the index on the served table.
- **Refresh.** By hand: download the file in a browser, then run `pnpm cedict:build --file <path>` and `pnpm cedict:load --remote`. The licence sets no refresh rule. A scheduled job waits on MDBG's answer about scripted downloads; see [docs/data-sources.md](data-sources.md#cc-cedict-chinese).
- **Before the first load** the tables do not exist, the query fails, and the tool reports CC-CEDICT as unavailable. The binding has no `database_id`; create the database or let the first deploy create it, as for JMdict.

## Views

Two views in v1, both in `packages/views`, both generic across dictionaries:

- `ui://dict/word-card`: headword, part of speech, numbered senses with examples, translations, a "Forms" button, and the attribution footer.
- `ui://dict/forms-table`: the paradigm as an accessible table, each form with a play button when audio exists.

Each view is plain TypeScript and CSS with no framework, built with Vite and `vite-plugin-singlefile` into one HTML file. The Worker bundle includes the files as strings, and `registerAppResource` from `@modelcontextprotocol/ext-apps` serves them. A small bundle matters because the host loads the view on every render. If the views grow, revisit Preact.

The views get their data from the tool result. They make no requests of their own, with two exceptions:

1. Audio plays from the Worker at `/et/audio/{audioFile}`. The view declares the Worker's own host in `_meta.ui.csp`.
2. The "Forms" button calls `get_word_forms` on this server through the MCP Apps bridge.

The Worker proxies audio instead of linking to EKI directly. Sõnaveeb serves each recording at `https://sonaveeb.ee/files/audio/{audioFile}`, for example `h_10753.mp3` for "maja". The response is MP3 data but has the header `Content-Type: application/json`, which an `<audio>` element may refuse. The proxy sets `audio/mpeg`, caches each file for 30 days, and keeps EKI's server out of the view's allowlist.

A "Save as flashcard" button is a candidate for v2. The view would send a message to the chat, and the model would call whatever flashcard connector the person has, such as Lymi. The dictionary server itself never talks to Lymi.

Views follow the host's theme and styles, which MCP Apps passes to each view, and support light and dark. Check the exact fields in the ext-apps 2.x docs when building slice 4.

## Website

The Worker serves a small website next to the MCP endpoints. Its first reader is a language learner who uses an AI assistant and wants the dictionary in it. Developers come second. Each page answers three questions: what this is, how to add it to my assistant, and whose data it is.

**Pages.** `/` lists the dictionaries with their status, language, publisher and license, plus a row to suggest one. Each live dictionary has a page at its slug, such as `/et`. It has two setup steps: copy the server URL, then choose an assistant (Claude, ChatGPT, VS Code, Grok Build or Claude Code) and follow its numbered steps. Then come things to ask, an example answer, the tools, the data credit and a FAQ. `/docs` has an overview, full setup steps, the tool reference, data and licenses, and the privacy notice. A dictionary that is not live yet, such as JMdict or Wiktionnaire, appears in the list with its endpoint but without a page, and its MCP server's `websiteUrl` points to `/`. JMdict's row carries EDRDG's acknowledgement for JMdict and KANJIDIC2, with links to the licence and both project pages, and CC-CEDICT's row credits MDBG and CEDICT; the plain-text landing page carried both before the website replaced it.

**How it is built.** Pages are server-rendered strings from `apps/worker/src/site`, with no client framework. An `html` tagged template escapes every interpolated value, so dictionary text cannot inject markup. CSS is inline in each page. The only script is `/site.js`. It turns on the copy button and turns the setup guides into tabs, one per assistant. Without it the URL is still a selectable field and every guide shows in full. The content security policy allows only the site's own scripts, images and fonts. Pages set no cookies and load no analytics. Endpoints on pages use the host the request came to, so a preview shows its own URL. Canonical URLs, the sitemap and structured data always use `https://dict.lymi.app`.

**Look.** The site has its own design system. It shares Lymi's calm and its plain voice but none of its tokens, fonts or colors: headings in Source Serif 4, body text in the system sans, cool ink on near-white, a 12-column grid. Pages are built from the dictionary catalog, so a new dictionary gets its row, its page and its sitemap entry from one record in `catalog.ts`. The hero shows the dictionary tiles, not a sample word. The example answer on a dictionary page is set like a dictionary entry. Light and dark follow the system setting. [DESIGN.md](../DESIGN.md) records the tokens and components. [PRODUCT.md](../PRODUCT.md) records who the site is for. The site uses no branding of EKI, Sõnaveeb or any other source, and says it is not affiliated.

**Assets.** Icon sources are SVGs in `apps/worker/site-assets/icons`, drawn for this project. Share cards are HTML in `site-assets/og`. `pnpm site:assets` renders the PNGs and the ICO (it needs `rsvg-convert` and Chrome) and writes `apps/worker/src/site/assets.generated.ts`, which embeds every served file as base64. Embedding keeps the site inside the Worker bundle with no `assets` binding and no change to `wrangler.jsonc`. Assistant logos for the setup tabs are in `site-assets/clients`, taken from each vendor's own files. The heading font is Source Serif 4, self-hosted under the SIL Open Font License, which is served at `/fonts/OFL.txt`. The whole set is about 370 KB of files, 490 KB once embedded as base64.

**Search.** Indexing is on from the first deploy (Kateryna, 2026-12-06). Every page has its own title, description, canonical URL, Open Graph and Twitter card with a 1200 by 630 PNG, and JSON-LD: `WebSite` on `/`, `SoftwareApplication` with an `isBasedOn` `Dataset`, `BreadcrumbList` and `FAQPage` on a dictionary page, and `TechArticle` on docs pages. The Sõnaveeb page carries Estonian text with `lang="et"`, such as "eesti keele sõnaraamat MCP", for people searching in Estonian. `robots.txt` allows the pages, disallows `/*/mcp` and names the sitemap. Any host other than `dict.lymi.app`, such as `workers.dev` or a local server, answers with `X-Robots-Tag: noindex`, so previews stay out of search results.

**Icons.** There is a project mark and one tile per dictionary: a serif lowercase letter on the language's color (Kateryna chose this direction on 2026-12-06). Sõnaveeb is õ on blue, Bokmålsordboka å on ochre, Nynorskordboka ø on teal, JMdict あ on vermilion and Wikisłownik ł on plum. The mark is an a on near-black with four dots in language colors. Each is a 64 by 64 SVG and a 512 by 512 PNG. The MCP server sends them in `serverInfo` with its `title` and `websiteUrl` ([`apps/worker/src/site/listing.ts`](../apps/worker/src/site/listing.ts)). What each listing needs, as read on 2026-12-06:

- MCP specification 2025-11-25: `icons` entries have `src`, `mimeType`, `sizes` and `theme`. Clients must support PNG and JPEG and should support SVG and WebP. Same-origin HTTPS is recommended.
- Official MCP registry, `server.json` schema 2025-12-11: `icons` with an HTTPS `src` of at most 255 characters and a PNG, JPEG, SVG or WebP type. A remote server is listed under `remotes` with type `streamable-http`. The name needs a namespace the publisher can prove: `io.github.<user>/…`, or DNS proof on `lymi.app`. HTTP proof does not cover subdomains.
- Claude connector directory: an icon is required, but its format is not documented. The submission also asks for a documentation URL, a privacy policy URL and a support contact; `/docs/setup`, `/docs/privacy` and GitHub issues cover them. Every tool needs a `title` and `readOnlyHint`.
- Glama: listings are claimed through a `glama.json` file; icon handling is not documented.
- Smithery: its documentation pages returned 404 on 2026-12-06, so its icon rules are unverified.

The 512 PNG plus an SVG with `sizes: ["any"]`, both on the server's own origin, meets every documented rule.

## Hosting

| Piece | Choice |
|---|---|
| Runtime | One Cloudflare Worker named `open-dictionaries-mcp`, on the custom domain `dict.lymi.app` in Lymi's Cloudflare zone. Its only link to Lymi is the zone: no shared code, secrets, cookies or deploys. Wrangler turns off the `workers.dev` URL once a custom domain is set, so `dict.lymi.app` is the only address. |
| MCP transport | Streamable HTTP through `createMcpHandler` from `agents` 0.35, with an SDK v2 server factory (the stateless form). The package marks `McpAgent` as feature-frozen. |
| SDKs | `@modelcontextprotocol/server` 2.x, `@modelcontextprotocol/ext-apps` 2.x, `zod` 4 |
| Routes | `/` lists the dictionaries. `/et`, `/nb` and `/nn` are the Sõnaveeb, Bokmålsordboka and Nynorskordboka pages with setup steps and credits. `/docs`, `/docs/setup`, `/docs/tools`, `/docs/data` and `/docs/privacy` are the documentation. `/et/mcp`, `/nb/mcp`, `/nn/mcp`, `/ja/mcp`, `/pl/mcp`, `/sv/mcp`, `/zh/mcp`, `/fr/mcp`, `/de/mcp` and `/es/mcp` are the MCP endpoints, one per dictionary; the dictionaries without a page get one when they go live. `/et/audio/{file}` proxies recordings. `/health` is the health check. `/robots.txt`, `/sitemap.xml`, `/site.webmanifest`, `/favicon.ico`, `/icons/*`, `/og/*` and `/fonts/*` serve the website's files. The [Website](#website) section has the details. |
| Plan | Workers Paid, for the CPU limit (see the CPU section). |
| Secrets | `EKILEX_API_KEY` through `wrangler secret put`. It never leaves the Worker. Locally, the key is the 1Password item "Ekilex API key" (Personal vault, field `credential`), read with `op read`. |
| Auth | None. The server is public and read-only. |
| Deploys | A push to `main` runs CI, and after `verify` passes, the `deploy` job runs `wrangler deploy` and then `pnpm try majas` against `https://dict.lymi.app/et/mcp`. It reads a Cloudflare API token from the `CLOUDFLARE_API_TOKEN` repository secret and the account from the `CLOUDFLARE_ACCOUNT_ID` repository variable. The token comes from the "Edit Cloudflare Workers" template, limited to this account and the `lymi.app` zone. `EKILEX_API_KEY` stays a Worker secret and never goes into GitHub. Deploys run one at a time and are never cancelled midway. |
| Logs | Tool name, latency, cache hit, and Ekilex status, through Workers Logs. Query text is not logged, because a model sometimes passes a whole sentence of the user's text. |

The Worker is separate from Lymi's app: separate deploy, separate secrets, no shared cookies. If the dictionary gets a traffic spike, Lymi stays up.

Decisions about the website on this host (Kateryna, 2026-12-06):

- **Code location.** The website lives in this repository, in `apps/worker/src/site`, and ships with the Worker.
- **Look.** A similar calm feel to Lymi, but its own design system, so it does not read as a Lymi page. No Lymi tokens or fonts are copied. Kateryna replaced the earlier plan to copy a slice of Lymi's tokens on 2026-12-06. [DESIGN.md](../DESIGN.md) records the system.
- **Branding.** No full Lymi branding. Every page's footer says "Made by Lymi" and links to https://lymi.app, and the structured data names Lymi as the parent organization.
- **Copy.** Plain language for people who use AI assistants comes first. Pages also use the terms developers search for: MCP server, Model Context Protocol, remote MCP endpoint, Streamable HTTP, Ekilex API and open source.

## Testing

- **Normalizer.** Real Ekilex responses, recorded with `pnpm fixtures:record` and committed, with behaviour tests of the resulting `Entry`. The fixture set covers a homonym ("tee"), an inflected form ("majas"), a verb ("minema"), a word with non-public items, and a learner-level word. The fixtures are CC BY 4.0 data, so their folder carries the attribution.
- **Ekilex contract.** `pnpm test:contract` calls the live API for maja, läksin and vist. CI runs it weekly and fails when a field the normalizer depends on disappears.
- **MCP.** An in-process MCP client calls each tool and checks `content`, `structuredContent`, and `_meta.ui`. Run MCP Inspector by hand before each release.
- **Views.** Check each view in Claude on the web, in ChatGPT, and as text in Claude Code before each release.

## Delivery slices

Each slice ends with something a person can use and a way to see that it works.

| # | Slice | Proof |
|---|---|---|
| 1 | `lookup_word` in text only, local, against fixtures and the live API | MCP Inspector shows "majas" resolving to maja, with senses and the attribution line. CPU time on a cache miss is measured. |
| 2 | Deploy to `https://dict.lymi.app/et/mcp` | Added as a custom connector in Claude, it answers "what does *majas* mean?" on desktop and phone. |
| 3 | `get_word_forms` and `search_words` in text | Claude produces a correct paradigm for "minema" without guessing. |
| 4 | Word card view | Renders in Claude and ChatGPT. Claude Code still gets the full text. |
| 5 | Forms table with audio | Audio plays inside the view in Claude. |
| 6 | Website and docs (built), README, registry listings (official MCP registry, Smithery, Glama) | Searching "Sõnaveeb MCP" in those registries finds it. |
| 7 | JMdict adapter at `/ja/mcp`, served from D1 | `pnpm try 食べる` returns 食べる with readings, senses and the EDRDG credit line. |
| 8 | KANJIDIC2 at `/ja/mcp` as `lookup_kanji`, from the same D1 database | `pnpm try --kanji 日` returns its readings, meanings, grade and the KANJIDIC2 credit line. |

Email EKI between slices 2 and 6, before sharing the URL publicly.

## Open questions

1. **Audio license.** The recordings are at `sonaveeb.ee/files/audio/{audioFile}`. Whether they fall under the same CC BY 4.0 as the text is not stated. Ask EKI.
2. **EKI's view on a shared key and load.** Neither the Sõnaveeb terms nor the Ekilex terms of use (last changed 2022-05-09) mention API limits or shared keys. Ask before the public launch.
3. **`wwUnif` and `wwLite` meaning.** The flags behave as expected on "maja". Compare a few learner words with the learner Sõnaveeb before launch.

Resolved on 2026-12-06 with real API calls: the repository name is `open-dictionaries-mcp`, the dataset code is `eki` ("EKI ühendsõnastik 2026", one of 181 datasets), form search resolves inflected forms, the CPU budget calls for Workers Paid, and the host is `dict.lymi.app`.

## Sources

- Ekilex OpenAPI spec: `https://ekilex.ee/v3/api-docs`. The paths, schemas, and the `ekilex-api-key` header above come from it.
- Sõnaveeb terms (CC BY 4.0, commercial use allowed, attribution and change notes required): https://sonaveeb.ee/regulations
- Sõnaveeb citation format: https://sonaveeb.ee/about?lang=en
- MCP Apps specification and SDK: https://github.com/modelcontextprotocol/ext-apps
- Cloudflare remote MCP guide: https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/
- Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- MCP specification, `Icon` and `Implementation`: https://modelcontextprotocol.io/specification/2025-11-25/schema
- MCP registry `server.json` schema: https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json
- Claude connector directory submission: https://claude.com/docs/connectors/building/submission and https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy
- Glama `glama.json`: https://glama.ai/blog/2025-07-08-what-is-glamajson
