# Architecture: open dictionary MCP server, starting with Sõnaveeb

Status: slice 1 built and deployed to `https://dict.lymi.app/sonaveeb/mcp`, 2026-12-06. It was first served at `/et/mcp`, which still answers. Per-dictionary answers and Sõnaveeb's four tools designed and built on 2026-12-06. The repository is `open-dictionaries-mcp`.

## Summary

The project is one public MCP server for each dictionary, all running in one Cloudflare Worker. Anyone adds a dictionary by pasting its URL, for example `https://dict.lymi.app/sonaveeb/mcp`, with no account and no API key of their own. The Worker calls the Ekilex API with the project's key, keeps only what Sõnaveeb publishes, and caches the result.

Each dictionary owns its answers. It declares its own tools, each with its own typed answer schema and its own text rendering, so it can return everything its source publishes. A shared core supplies the MCP server, the attribution, the learner and full levels, caching, rate limits and a small set of card primitives that every rendering is built from. People use one dictionary at a time, so nothing needs one answer shape for all of them.

Every tool answers in plain text first, with the typed answer next to it as `structuredContent`.

## Goals and non-goals

Goals for v1:

- A person adds the server by URL and it works, with no sign-in.
- Answers carry the source's data accurately, with the attribution its license requires.
- The text output is complete on its own, so text-only clients such as Claude Code lose nothing important.
- Each dictionary returns everything its source publishes, in a shape that fits that source.
- One tool definition feeds the MCP server, the tests and the dictionary's docs page.

Not in v1:

- Writing to Ekilex. Every tool is read-only.
- Term bases and specialist dictionaries. Their authors hold the copyright, so v1 uses only the EKI combined dictionary.
- Flashcards. That is Lymi's job.
- A local stdio package. Possible later from the same code.
- User accounts, history, or personalisation.

## System overview

```mermaid
flowchart LR
  client["MCP client<br/>(Claude, ChatGPT, VS Code)"]
  subgraph worker["Cloudflare Worker: dict"]
    router["router<br/>/ · /sonaveeb · /sonaveeb/mcp"]
    handler["createMcpHandler<br/>(stateless, Streamable HTTP)"]
    server["core: createDictionaryServer<br/>registers each tool"]
    wrap["worker: limitTools, cacheTools"]
    endpoint["adapters/sonaveeb: createSonaveeb<br/>lookup_word · get_word_forms<br/>get_collocations · get_related_words"]
  end
  cache[("Cache API<br/>typed answers")]
  ekilex["Ekilex API<br/>ekilex.ee/api"]

  client -- "POST /sonaveeb/mcp" --> router
  router -- "MCP request" --> handler
  handler -- "tools/call" --> server
  server -- "tool.call(input)" --> wrap
  wrap -- "read and write" --> cache
  wrap -- "on a miss" --> endpoint
  endpoint -- "GET with ekilex-api-key" --> ekilex
```

The Worker holds no state between requests. There are no Durable Objects. The only stored data is the edge cache and the D1 databases of the dictionaries loaded from bulk downloads.

## A lookup, step by step

This is `lookup_word` for the inflected form "majas" ("in the house"), with an empty cache.

```mermaid
sequenceDiagram
  participant C as MCP client
  participant W as Worker (/sonaveeb/mcp)
  participant K as Cache API
  participant E as Ekilex API

  C->>W: tools/call lookup_word {query: "majas"}
  W->>W: parse input: {query: "majas", level: "full"}
  W->>K: match /cache/v2/sonaveeb/lookup_word?query=majas&level=full
  K-->>W: miss
  W->>E: GET /api/form/search/majas
  E-->>W: [{wordId: 199880, wordValue: "maja"}]
  W->>E: GET /api/word/details/199880/eki
  E-->>W: WordDetails, 784 KB (lexemes, meanings, usages, collocations)
  W->>W: keep what Sõnaveeb shows, map to WordLookup
  W->>K: put the WordLookup (7 days)
  W-->>C: Markdown text + structuredContent (WordLookup)
```

Form search handles inflected forms and base forms alike. Tested on 2026-12-06: "majas" returns maja, "läksin" returns minema, and "vist" returns both homonyms, so every Sõnaveeb tool expects several word IDs. Words with no paradigm, such as phrases, may not come back from form search. For those, the tools fall back to `/api/word/search/{word}/eki`. A fixture test covers the fallback; it has not been seen live yet.

## Repository layout

One repository, pnpm workspaces, TypeScript throughout.

```
packages/core        tool definition, MCP server, card primitives, Entry, attribution, levels
adapters/sonaveeb    Ekilex client, answer schemas, normalizer, renderer, four tools, fixtures
adapters/jmdict      JMdict and KANJIDIC2 from D1, normalizer to Entry, fixtures
adapters/ordbokene   Ordbøkene API client, normalizer to Entry, fixtures
adapters/wikislownik Kaikki.org build to SQL, D1 lookup, normalizer to Entry, fixtures
adapters/cedict      CC-CEDICT build to SQL, D1 lookup, pinyin keys, fixtures
adapters/lexin       Isof XML build to SQL, D1 lookup, normalizer to Entry, fixtures
adapters/wiktionary  one adapter for the French, German and Spanish Wiktionary editions, same pipeline
apps/worker          router, cache, rate limit, wrangler.jsonc
apps/site            Astro website: home, dictionary pages, docs; built to apps/site/dist
docs/                this document, dictionary notes, licensing notes
```

`packages/core` knows nothing about Ekilex or D1. The adapters know nothing about MCP or the Worker. The Worker wires them together. `no-restricted-imports` overrides in [`.oxlintrc.json`](../.oxlintrc.json) enforce it.

## Answers: what is shared and what each dictionary owns

Decided on 2026-12-06: each dictionary owns the shape of its answers. The first plan had one dictionary-neutral `Entry` and one word card for every dictionary. Each new source showed what that costs: data it publishes either went missing or landed in a field that means something else (see [What the other dictionaries would gain](#what-the-other-dictionaries-would-gain)). A shared shape would pay off if one person compared several dictionaries in one answer. They do not: a person adds the endpoint for the language they are learning and uses that one. So the shape follows the source, and only the pieces that really are the same are shared.

**Shared, in `packages/core`:**

- The MCP server. [`createDictionaryServer`](../packages/core/src/server.ts) registers every tool of an endpoint with its title, description, input and output schemas, and the annotations `readOnlyHint: true` and `openWorldHint: true`.
- `Attribution` and `renderSource`, the credit line every answer ends with.
- `Level`: `full` or `learner`, for sources that publish a learner edition.
- The rule to show only what the source publishes (see [Show only what Sõnaveeb shows](#show-only-what-sõnaveeb-shows)).
- Caching and rate limits, in `apps/worker`, which wrap any tool without knowing its answer.
- Card primitives, in [`packages/core/src/card.ts`](../packages/core/src/card.ts). A card is a list of blocks, and `renderCard` turns it into Markdown:

  | Block | Holds | Renders as |
  |---|---|---|
  | `headword` | the word, its homonym number, readings and labels | `## maja` |
  | `sense` | a number, definitions and details: lines, tag lists and examples | `1. definition` with indented detail lines |
  | `examples` | example sentences, each with an optional translation | `Examples: text (translation) · …` |
  | `tags` | a label and words, each with its own labels | `Synonyms: hoone (harv), …` |
  | `forms` | a forms table: columns, and rows of cells; a cell has the form, an optional pronunciation and an optional audio URL | a Markdown table, variants joined with ` ~ ` |
  | `line` | one sentence | the sentence |
  | `source` | an `Attribution` | the credit line |

  A dictionary composes these in its own order. It does not have to use them, but text built from them reads the same across dictionaries, and a future view can draw the same blocks.

**Owned by each dictionary, in its adapter:**

- Its typed answer schemas, in zod. Sõnaveeb's are in [`adapters/sonaveeb/src/answers.ts`](../adapters/sonaveeb/src/answers.ts).
- Its text rendering, built from the card primitives. Sõnaveeb's is in [`render.ts`](../adapters/sonaveeb/src/render.ts).
- Its tool list: which questions the source can answer, and with what input.

## How a dictionary declares its tools

A dictionary is a `DictionaryEndpoint`: a slug, a name, the language name and a list of tools. Each tool comes from [`defineTool`](../packages/core/src/tool.ts), which takes one typed spec:

| Field | Used by |
|---|---|
| `name`, `title`, `description` | the MCP server, the docs page |
| `input`: a zod object | the MCP server's input schema, the cache key, the docs page (as JSON Schema) |
| `output`: a zod object | the MCP server's output schema, the cache, which drops an entry that no longer parses |
| `examples`: arguments and what they show | the docs page, and the tests, which call every example and expect it to find something |
| `run(input)` | the source lookup, returning the typed answer |
| `render(answer)` | the Markdown text |
| `found(answer)` | the cache lifetime: 7 days when found, 1 day when not |

`defineTool` checks the input against `input`, calls `run`, and returns the text, the typed answer as `structuredContent`, and `found`. Everything after that sees only `DictionaryTool`, so the server, the cache and the rate limit treat every tool the same way.

[`toolCatalog(endpoint)`](../packages/core/src/tool.ts) returns the same definitions as plain data for the docs: each tool's name, title, description, input as JSON Schema, and examples. The per-dictionary docs page reads it, so a tool's documentation cannot drift from the tool. The page itself belongs to the website work.

**Dictionaries still on `Entry`.** JMdict, Ordbøkene, Wikisłownik, CC-CEDICT, Lexin and the three Wiktionary editions keep the shared `Entry` for now. [`entryEndpoint(dictionary)`](../packages/core/src/entry-tools.ts) turns any `Dictionary` into an endpoint with `lookup_word`, and `lookup_kanji` where the dictionary has kanji, with the same input, output and text as before. Moving one of them to its own answers is a change to its adapter only.

## The shared entry format

`Entry` is the answer of `lookup_word` on every dictionary that has not moved to its own answers. The zod schemas in [`packages/core/src/entry.ts`](../packages/core/src/entry.ts) are the definition; the types come from them.

- An `Entry` is one headword and homonym number, with one or more senses and an `Attribution`.
- A `Sense` carries its number ("1", "1.2"), definitions, part of speech, register labels, CEFR level, examples, synonyms and translations.
- `writings` and `readings` list every spelling, the headword included. JMdict fills them with kanji forms and kana readings, CC-CEDICT with simplified and traditional forms and pinyin. Each has its labels, such as "ateji", and `common`, which the adapter derives from the source's frequency tags. `priority` keeps those tags as published, such as `ichi1` and `nf25`.
- A reading's `readsWritings` is false when it is not a true reading of the kanji, such as a katakana loanword spelling. Its `appliesTo` names the written forms it belongs to, and is missing when it belongs to all of them.
- A sense's `restrictedTo` limits it to some writings or readings. `notes` carries the source's remarks on usage. `domains` holds subject labels such as "food, cooking", apart from `register` labels such as "colloquial".
- `matchedForm` is set when the query was an inflected form.
- `Attribution` names the dictionary, publisher, dataset and system, the license, a link to the word on the source's own site, and the retrieval date. `system` is optional for sources read from a file, and `notice` carries wording a licence requires word for word, such as EDRDG's.

**A kanji is not an `Entry`.** A kanji has readings by type (on, kun, name), meanings without senses, and facts about the character itself: stroke count, school grade, JLPT level and frequency. Decided on 2026-12-06: [`packages/core/src/kanji.ts`](../packages/core/src/kanji.ts) defines its own `Kanji` schema, and a `Dictionary` offers kanji through an optional `kanji` lookup. `entryEndpoint` lists `lookup_kanji` only on an endpoint whose dictionary has one. This was the first answer shaped by its source; the per-dictionary design generalises it.

- `onReadings`, `kunReadings` and `nameReadings` keep the source's notation: katakana for on, hiragana for kun with `.` before okurigana and `-` for an affix.
- `grade` keeps KANJIDIC2's numbers (1 to 6, 8, 9, 10) and the renderer names them. `oldJlptLevel` is the four-level test used before 2010; no official kanji list exists for N1 to N5. `frequencyRank` is the rank by use in newspapers.
- Each `Kanji` carries its own `Attribution`, linked to that kanji on the source's own site.
- `lookup_kanji` drops whitespace, variation selectors and other invisible characters, composes a character typed with combining marks, and asks the source once for each distinct character left. It does not put a single character in NFC: NFC maps each CJK compatibility ideograph, such as 神 U+FA19, to its unified form, and KANJIDIC2 lists 75 of them as kanji of their own. It shows the answers in the order asked and lists the rest as missing.

The JMdict adapter maps its fields this way:

- English glosses go in `definitions`, because they are the meaning a reader looks for.
- `misc` and `dial` tags go in `register`, `field` tags in `domains`, and `s_inf` in `notes`. Labels come from the file's own DTD.
- JMdict has no homonym numbers, so `homonym` is the entry's position among the results that share its headword.
- Cross-references, antonyms and loanword sources are left out of the first version.

### What the other dictionaries would gain

`Entry` loses four kinds of data. Each dictionary can recover them by moving to its own answers, one adapter at a time.

| Loss | Where it shows | What a dictionary's own answer would hold |
|---|---|---|
| Grammar features sit in `partOfSpeech` | Ordbøkene adds noun gender ("masculine or feminine"); Wikisłownik and the Wiktionary editions add every entry tag, such as gender, aspect or "Anglicism" | Part of speech apart from gender, aspect and the other features, each with its own field |
| Topic and untranslated labels land in `register`, while `domains` stays empty | Wikisłownik and the Wiktionary editions put every `tags` and `raw_tags` value in `register`, so subject labels such as "Curling", "Félinologie", "Derecho" and Polish "środ." sit next to "colloquial"; Lexin and Ordbøkene leave `domains` empty | Registers, subject areas and usage notes as separate lists, with the source's own label text |
| Structured data flattened into `notes` | Lexin's pronunciation, inflected forms, compounds, constructions and set expressions; Ordbøkene's compound lists; CC-CEDICT's measure words | Lexin: pronunciation on the headword, a forms table, compounds and idioms as lists or a `get_related_words` tool. CC-CEDICT: measure words as a list on the sense. Ordbøkene: compounds as a list, and the set phrases (sub-articles) it now leaves out |
| No field for forms, pronunciation or audio | Lexin, Ordbøkene, Wikisłownik and the Wiktionary editions publish inflected forms, used today only to find the word; Lexin and the Wiktionary editions publish pronunciation; Lexin and Sõnaveeb have audio | A `get_word_forms` tool built on the `forms` block, a pronunciation on the headword block, and audio in a form cell once the license allows it |

## Sõnaveeb's tools

Sõnaveeb is the first dictionary on its own answers. It offers four read-only tools, each defined in [`adapters/sonaveeb/src/index.ts`](../adapters/sonaveeb/src/index.ts). Every tool takes any form of a word and finds the base word by form search.

| Tool | Input | Returns | Ekilex calls |
|---|---|---|---|
| `lookup_word` | `query`, `level` (`full` or `learner`) | For each word: the matched form ("majas" is the singular inessive of maja), a note on its forms, and numbered senses with definitions, part of speech, registers, CEFR level, government ("kuhu?"), grammar notes, where-to forms ("majja"), examples, synonyms with their registers, translations by language, and the number of collocations and related words, which point to the other tools | form search, word details |
| `get_word_forms` | `query` | Each paradigm: inflection type, main forms, and every form with its morphological code, English and Estonian label, and EKI's stress and stem marks ("m`ajja") | form search, word search, paradigm details |
| `get_collocations` | `query` | For each sense: collocations grouped by the neighbouring word's part of speech and relation ("with an adjective": uus maja), with examples | form search, word details |
| `get_related_words` | `query`, `level` | Set expressions, compounds that start or end with the word, derived words, similar words and possible equivalents in other languages, in Sõnaveeb's order | form search, word details |

Collocations and related words have their own tools because they are long: maja has 58 collocations in its first sense and over 200 related words. `lookup_word` gives their counts, so the model knows to ask.

Not served yet: etymology, the lexemes' constructs and secondary collocations, the morphological comment at learner level, and a wildcard `search_words`. `find_estonian_word`, which would take an English or Russian word and return Estonian headwords through `/api/meaning/search`, is still a candidate.

**Audio.** Paradigm forms carry an `audioFile`. It is not served until EKI confirms the recordings' license. When it is, the form's `audio` URL goes in the `FormCell.audio` of the forms table, served through a Worker proxy (see [Views](#views)).

## Show only what Sõnaveeb shows

**The normalizer drops everything that Sõnaveeb does not publish.** Ekilex is EKI's editing system, not a publishing API, so its responses carry internal material:

- Items with `public: false`, which are unpublished drafts.
- `forums` on words and meanings, which are lexicographers' internal discussions.
- `createdBy` and `modifiedBy`, which are EKI staff names.
- Datasets other than `eki`, including term bases with their own authors' copyright.

The rule, checked on each item separately: keep an item when `public` is true and `wwUnif` is true; at the learner level, require `wwLite` instead. In "maja", sense 1 has `wwLite: true` but most of its example sentences do not, so the learner level shows the sense with fewer examples. Translations carry `lexemePublic` instead, and some are false.

Some items carry the flags differently. Each case below was checked against Sõnaveeb's own pages for maja and minema on 2026-12-06:

| Item | Rule | Why |
|---|---|---|
| Lexemes, definitions, examples | `public` and `wwUnif`, or `wwLite` for learners | The rule as stated |
| Translations | `lexemePublic` | Translations carry no `public` flag |
| Government, grammar notes, where-to forms, related words | `wwUnif`, or `wwLite` for learners, without `public` | Ekilex sends `public: false` on every one of them, and Sõnaveeb shows them all. Requiring `public` would drop "kuhu?" from minema and every compound of maja |
| Synonyms | `lexemePublic`; at the full level, also Estonian words of type `MEANING_REL` | Ekilex sends `lexemePublic: false` on every `MEANING_REL` word in maja and minema, and Sõnaveeb's full view shows them all. The learner view shows a shorter list that the API data does not reproduce, so the learner level keeps only `lexemePublic` words, which in those two words means none |
| Collocations | All, from lexemes shown at the full level | Collocations carry no flags. They come from a separate dataset, "Eesti keele naabersõnade sõnastik 2019", which Sõnaveeb shows in full. The learner view shows none, so `get_collocations` has no level |
| Word forms | The main paradigm, without secondary paradigms or forms marked `??`, and only for a word that word search in dataset `eki` returns with `wordPublic: true` | Sõnaveeb shows the same table. A word found by form search but missing from `eki` or unpublished there has no Sõnaveeb page. The word-level `public` field is false even for maja, so it is not used |

What the real responses showed (2026-12-06, "maja", dataset `eki`):

- Six senses (1, 1.1 to 1.4, and 2). All are public and `wwUnif`. Senses 1 and 1.2 are also `wwLite`, and sense 1 has proficiency level `A1`.
- Translations are in `synonymLangGroups`, not `meaningWords`: Russian, English, French, and Ukrainian.
- `valuePrese` holds markup such as `<eki-stress>о</eki-stress>` for stress marks. Text output uses `value`.
- Paradigm forms carry `displayForm` with Ekilex's own stress and stem marks ("maja[s", "m`ajja"). `get_word_forms` returns it as the form's `pronunciation` and shows it in the text when it has a stress mark.
- No `forums` entries came back for "maja", but the field exists on words and meanings, so the normalizer still drops it.

Known differences from Sõnaveeb: the learner view renumbers senses (maja's 1.2 shows as 1.1) and the tools keep Ekilex's numbers; the learner view's synonyms are mostly not shown.

Tests for these rules use recorded responses that contain non-public items, so a regression fails the build.

## Caching and load on EKI

The Worker caches each tool's typed answer, not raw Ekilex responses. Answers are a fraction of the size, so a cache hit costs little CPU. [`apps/worker/src/cache.ts`](../apps/worker/src/cache.ts) wraps every tool of an endpoint, so every dictionary gets the cache without knowing about it.

- **Where:** the Workers Cache API. It is free and has no write limit. It is per data center, so the first request in each region misses. It does nothing on `workers.dev` hosts, so caching needs the custom domain. KV is the fallback if the hit rate is poor, but its free tier allows only 1,000 writes a day.
- **Keys:** `/cache/<version>/<slug>/<tool>?<input>` under the Worker's own host, built from the input after its schema has parsed it, defaults included. `WordQuery` trims the query and puts it in Unicode NFC, so a decomposed "jää" from a macOS client is the same lookup. Case is kept, because a capitalised word can be a different headword. Raise `CACHE_VERSION` when an answer schema or a publication rule changes, so no stale answer outlives the deploy. A cached answer that no longer parses as the tool's output counts as a miss.
- **Lifetime:** 7 days for an answer that found something, 1 day for one that found nothing; the tool's `found` decides. EKI edits continuously, but a week-old definition is fine for this use, and `retrievedAt` shows the date. A call that fails with `DictionaryUnavailable` is not cached.
- **Rate limits:** the Workers rate-limiting binding `LOOKUP_LIMITER` caps each client IP at 60 tool calls a minute across all tools, counted per Cloudflare location. Cache hits count too. Past the limit the tool answers with an error that tells the model to wait a minute. A global cap on Ekilex calls waits for EKI's answer about acceptable load.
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
| `/wiktionnaire/mcp` | Wiktionnaire | `WIKTIONARY_FR` | `wiktionary-fr` |
| `/wiktionary-de/mcp` | German Wiktionary | `WIKTIONARY_DE` | `wiktionary-de` |
| `/wikcionario/mcp` | Wikcionario | `WIKTIONARY_ES` | `wiktionary-es` |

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

**Plan on Workers Paid ($5 a month).** Word details for "maja" are 784 KB, even limited to dataset `eki`. Collocations make up 77% of that, and the API has no way to leave them out. Ekilex answers in about 0.25 s, which costs no CPU, but parsing 784 KB of JSON in a Worker will likely pass the free plan's 10 ms limit on every cache miss. The Paid plan allows 30 seconds. Measured on 2026-12-06 with `wrangler tail`: an uncached lookup takes 21 ms of CPU for "majas" and 22 ms for "läksin". A cache hit skips the parse. `get_word_forms` uses the small `/api/paradigm/details` endpoint (10 KB for "maja"). `lookup_word`, `get_collocations` and `get_related_words` each parse the full word details, which are 2.4 MB for "minema"; measure their CPU with `wrangler tail` after the deploy.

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

A remote `--file` import is all or nothing, so a failed import leaves the old data in place. But D1 does not answer queries while an import runs, so `/jmdict/mcp` answers "unavailable" while the 66 MB import runs, once a week. If that matters, load the rows in batched `--command` calls instead, which do not lock the database, and keep the swap file as it is.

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

Not built. The earlier plan was two generic views, a word card and a forms table, drawn from `Entry` for every dictionary. That plan is replaced: a view draws card blocks, not an answer type. A dictionary's renderer already builds its card from the primitives in [`card.ts`](../packages/core/src/card.ts), so a future view can take the same blocks as `structuredContent` beside the answer and draw a headword, numbered senses, tag lists, examples, a forms table and the credit line for any dictionary, without knowing its answer schema.

When views are built:

- Each view is plain TypeScript and CSS with no framework, built into one HTML file, and served with `registerAppResource` from `@modelcontextprotocol/ext-apps`. The text answer stays complete on its own for text-only clients.
- Audio, once EKI confirms its license, plays from the Worker at `/sonaveeb/audio/{audioFile}`, the URL in `FormCell.audio`. Sõnaveeb serves each recording at `https://sonaveeb.ee/files/audio/{audioFile}`, for example `h_10753.mp3` for "maja", with the header `Content-Type: application/json`, which an `<audio>` element may refuse. The proxy sets `audio/mpeg`, caches each file for 30 days, and keeps EKI's server out of the view's allowlist.
- A "Save as flashcard" button is a candidate. The view would send a message to the chat, and the model would call whatever flashcard connector the person has, such as Lymi. The dictionary server itself never talks to Lymi.

## Hosting

| Piece | Choice |
|---|---|
| Runtime | One Cloudflare Worker named `open-dictionaries-mcp`, on the custom domain `dict.lymi.app` in Lymi's Cloudflare zone. Its only link to Lymi is the zone: no shared code, secrets, cookies or deploys. Wrangler turns off the `workers.dev` URL once a custom domain is set, so `dict.lymi.app` is the only address. |
| MCP transport | Streamable HTTP through `createMcpHandler` from `agents` 0.35, with an SDK v2 server factory (the stateless form). The package marks `McpAgent` as feature-frozen. |
| SDKs | `@modelcontextprotocol/server` 2.x, `@modelcontextprotocol/ext-apps` 2.x, `zod` 4 |
| Routes | `/` lists the dictionaries. Each dictionary has a page at `/<slug>` with setup steps and credits, and its MCP endpoint at `/<slug>/mcp`, where the slug is the dictionary's name in lowercase ASCII: `sonaveeb`, `bokmalsordboka`, `nynorskordboka`, `jmdict`, `wikislownik`, `lexin`, `cedict`, `wiktionnaire`, `wiktionary-de`, `wikcionario`. A path names the dictionary, not its language, so two dictionaries for one language can coexist. The first endpoints (`/et/mcp`, `/nb/mcp`, `/nn/mcp`, `/ja/mcp`, `/pl/mcp`, `/sv/mcp`, `/zh/mcp`, `/fr/mcp`, `/de/mcp`, `/es/mcp`) still answer for clients added before the rename, and `_redirects` sends each language path, such as `/et`, to its dictionary page. `/docs` holds the docs. These pages are static files that `pnpm build` writes from `apps/site`; the Worker's `ASSETS` binding serves them before the Worker runs. `/sonaveeb/audio/{file}` proxies recordings. `/health` is the health check. A route works with or without a trailing slash. Any other path gets the site's 404 page with status 404. |
| Server listing | Each server introduces itself with a title such as "Sõnaveeb (Estonian dictionary)", a one-line description, `websiteUrl` set to the dictionary's page, such as `dict.lymi.app/sonaveeb`, and two icons: `/icons/<slug>-512.png` and `/icons/<slug>.svg`. The icons are the dictionary marks of the site: `pnpm icons:build` draws them from the site catalog's glyphs and the `--<slug>` colours in `global.css`, outlines the glyphs with the site's font (Hiragino Sans and Hiragino Sans GB for Japanese and Chinese, which come with macOS), renders the PNGs and embeds everything in `apps/worker/src/icons.generated.ts`. The icon URLs of the first routes, such as `/icons/et.svg`, still answer with the same files. `/favicon.ico` serves the project mark; the site has no file at that path or under `/icons`, so the Worker answers both. A route works with or without a trailing slash. |
| Plan | Workers Paid, for the CPU limit (see the CPU section). |
| Secrets | `EKILEX_API_KEY` through `wrangler secret put`. It never leaves the Worker. Locally, the key is the 1Password item "Ekilex API key" (Personal vault, field `credential`), read with `op read`. |
| Auth | None. The server is public and read-only. |
| Deploys | A push to `main` runs CI, and after `verify` passes, the `deploy` job runs `pnpm build`, `wrangler deploy` and then `pnpm try majas` against `https://dict.lymi.app/sonaveeb/mcp`. It reads a Cloudflare API token from the `CLOUDFLARE_API_TOKEN` repository secret and the account from the `CLOUDFLARE_ACCOUNT_ID` repository variable. The token comes from the "Edit Cloudflare Workers" template, limited to this account and the `lymi.app` zone. `EKILEX_API_KEY` stays a Worker secret and never goes into GitHub. Deploys run one at a time and are never cancelled midway. |
| Logs | Tool name, latency, cache hit, and Ekilex status, through Workers Logs. Query text is not logged, because a model sometimes passes a whole sentence of the user's text. |

The Worker is separate from Lymi's app: separate deploy, separate secrets, no shared cookies. If the dictionary gets a traffic spike, Lymi stays up.

## Testing

- **Adapters.** Real source responses, recorded with `pnpm fixtures:record` and committed, with behaviour tests through each tool's `call` (Sõnaveeb) or `Dictionary.lookup` (dictionaries on `Entry`). Every example in a tool definition is called and must find something. The Sõnaveeb fixtures cover a homonym ("tee"), an inflected form ("majas"), a verb with government and a conjugation ("minema", "läksin"), non-public items, a learner-level word, and a word with no paradigm. The fixtures are CC BY 4.0 data, so their folder carries the attribution.
- **Ekilex contract.** `pnpm test:contract` calls the live API through all four tools for maja, läksin and vist. CI runs it weekly and fails when a field the normalizer depends on disappears.
- **MCP.** An in-process MCP client lists each endpoint's tools and calls them through the Worker, checking `content`, `structuredContent` and the cache keys. Run MCP Inspector by hand before each release.
- **Core.** [`tools.test.ts`](../packages/core/test/tools.test.ts) checks `defineTool`, `toolCatalog` and `renderCard` with a small endpoint of its own.

## Delivery slices

Each slice ends with something a person can use and a way to see that it works.

| # | Slice | Proof |
|---|---|---|
| 1 | `lookup_word` in text only, local, against fixtures and the live API | MCP Inspector shows "majas" resolving to maja, with senses and the attribution line. CPU time on a cache miss is measured. |
| 2 | Deploy to `https://dict.lymi.app/et/mcp` | Added as a custom connector in Claude, it answers "what does *majas* mean?" on desktop and phone. |
| 3 | Per-dictionary answers; Sõnaveeb's `get_word_forms`, `get_collocations` and `get_related_words` | `pnpm try läksin --tool get_word_forms` gives minema's conjugation with EKI's stress marks. |
| 4 | Views that draw card blocks | Render in Claude and ChatGPT. Claude Code still gets the full text. |
| 5 | Forms table with audio, after EKI confirms the audio license | Audio plays inside the view in Claude. |
| 6 | Landing pages, README, registry listings (official MCP registry, Smithery, Glama) | Searching "Sõnaveeb MCP" in those registries finds it. |
| 7 | JMdict adapter at `/ja/mcp`, served from D1 | `pnpm try 食べる` returns 食べる with readings, senses and the EDRDG credit line. |
| 8 | KANJIDIC2 at `/ja/mcp` as `lookup_kanji`, from the same D1 database | `pnpm try --kanji 日` returns its readings, meanings, grade and the KANJIDIC2 credit line. |

Email EKI between slices 2 and 6, before sharing the URL publicly.

## Open questions

1. **Audio license.** The recordings are at `sonaveeb.ee/files/audio/{audioFile}`. Whether they fall under the same CC BY 4.0 as the text is not stated. Ask EKI.
2. **EKI's view on a shared key and load.** Neither the Sõnaveeb terms nor the Ekilex terms of use (last changed 2022-05-09) mention API limits or shared keys. Ask before the public launch.
3. **`wwUnif` and `wwLite` meaning.** The flags behave as expected on "maja" and "minema", with the exceptions in [Show only what Sõnaveeb shows](#show-only-what-sõnaveeb-shows). Learner synonyms and learner sense numbers still differ from the learner Sõnaveeb. Ask EKI how the learner view picks its synonyms.

Resolved on 2026-12-06 with real API calls: the repository name is `open-dictionaries-mcp`, the dataset code is `eki` ("EKI ühendsõnastik 2026", one of 181 datasets), form search resolves inflected forms, the CPU budget calls for Workers Paid, and the host is `dict.lymi.app`.

## Sources

- Ekilex OpenAPI spec: `https://ekilex.ee/v3/api-docs`. The paths, schemas, and the `ekilex-api-key` header above come from it.
- Sõnaveeb terms (CC BY 4.0, commercial use allowed, attribution and change notes required): https://sonaveeb.ee/regulations
- Sõnaveeb citation format: https://sonaveeb.ee/about?lang=en
- MCP Apps specification and SDK: https://github.com/modelcontextprotocol/ext-apps
- Cloudflare remote MCP guide: https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/
- Workers limits: https://developers.cloudflare.com/workers/platform/limits/
