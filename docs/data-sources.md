# Data sources

Every dictionary served here has a license that allows hosted, commercial reuse with attribution. This page is the record of each one: its terms, the credit it asks for, and what this project changes.

## Sõnaveeb (Estonian)

| | |
|---|---|
| Publisher | Eesti Keele Instituut (EKI) |
| Dataset | EKI ühendsõnastik, dataset code `eki` |
| Access | Ekilex API, `https://ekilex.ee`, with a free personal API key |
| License | CC BY 4.0, commercial use allowed ([Sõnaveeb terms](https://sonaveeb.ee/regulations)) |
| Endpoint | `/et/mcp` |

**Credit line.** Each tool answer ends with: `Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0. <link to the word> (retrieved <date>)`. `renderSource` in [packages/core/src/render.ts](../packages/core/src/render.ts) writes it from the entry's `Attribution`.

**What this project changes.** CC BY 4.0 asks that changes are stated. This project:

- keeps only what Sõnaveeb publishes, using the `public`, `wwUnif`, `wwLite` and `lexemePublic` flags;
- leaves out collocations, etymology, notes and images;
- reformats entries as plain text and structured JSON;
- adds English names for parts of speech and grammatical cases next to the Estonian ones.

**Not included.** Specialist dictionaries and term bases in Ekilex have their own owners and terms. Only dataset `eki` is served.

**Open with EKI.** Whether one shared API key behind a public server is acceptable, how much load EKI is comfortable with, and whether the audio recordings are CC BY 4.0 too. The audio is not served until EKI answers.

## JMdict (Japanese)

| | |
|---|---|
| Publisher | Electronic Dictionary Research and Development Group (EDRDG) |
| Dataset | JMdict_e, the Japanese–English part of JMdict |
| Access | Bulk download, `https://www.edrdg.org/pub/Nihongo/JMdict_e.gz`, rebuilt daily by EDRDG |
| License | CC BY-SA 4.0, commercial use allowed ([EDRDG licence statement](https://www.edrdg.org/edrdg/licence.html), read 2026-12-06) |
| Endpoint | `/ja/mcp` |

**What the licence asks.** Read on 2026-12-06 from EDRDG's own page:

- A server that shows words from the files must acknowledge EDRDG "on each screen display". Here that means every tool answer.
- The acknowledgement links to the licence and to the project page, `https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project`.
- Answers stay under CC BY-SA 4.0, and nobody may claim copyright over the material.
- A server "should update their dictionary versions at least once a month". Failing to is a breach of the licence. The data refreshes weekly, so one failed run still leaves time; [docs/architecture.md](architecture.md) has the update path.
- The glosses in languages other than English have their own copyright holders. Only JMdict_e, the English file, is served.

**Credit line.** Each tool answer ends with EDRDG's sample wording for a website, adapted to one word, followed by what CC BY-SA 4.0 asks for: `Source: JMdict_e <release date>, Electronic Dictionary Research and Development Group, via JMdict. CC BY-SA 4.0. <link to the word on WWWJDIC> (retrieved <release date>) JMdict is the property of the EDRDG and is used in conformance with the Group's licence: <licence link>. Project: <project link>. License: https://creativecommons.org/licenses/by-sa/4.0/. Adapted: reformatted, search-only forms left out; changes listed at <this section>`. `SOURCE` in [adapters/jmdict/src/normalize.ts](../adapters/jmdict/src/normalize.ts) holds the wording. The landing page and the README carry the acknowledgement too.

**What this project changes.** CC BY-SA 4.0 asks that changes are stated. This project:

- leaves out search-only forms (`sK`, `sk`) from answers, as EDRDG's own displays do, but still finds a word by them;
- converts JMdict's entity codes, such as `v1`, into labels from the file's own DTD;
- leaves out cross-references, antonyms and loanword sources in the first version;
- marks literal, figurative and trademark glosses in brackets after the gloss;
- reformats entries as plain text and structured JSON.

**Not included.** Glosses in German, French, Russian and the other languages of the full JMdict file, which have separate copyright. KANJIDIC and ENAMDICT, which are separate files.

**Open with EDRDG.** Nothing blocks hosted use. The licence suggests a donation when use brings a financial return; this project brings none today.

## CC-CEDICT (Chinese)

| | |
|---|---|
| Publisher | MDBG, with the CC-CEDICT editors; a continuation of CEDICT by Paul Andrew Denisowski |
| Dataset | CC-CEDICT, Chinese–English, simplified and traditional forms with Mandarin pinyin |
| Access | Bulk download, `https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz`, loaded into the D1 database `cedict` |
| License | CC BY-SA 4.0, commercial use allowed ([MDBG CC-CEDICT page](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), [CC-CEDICT wiki](https://cc-cedict.org/wiki/), read 2026-12-06) |
| Endpoint | `/zh/mcp` |

MDBG's download page, read on 2026-12-06, says: "This work is licensed under a Creative Commons Attribution-ShareAlike 4.0 International License", and that it means "you are allowed to use this data for both non-commercial and commercial purposes provided that you: mention where you got the data from (attribution) and that in case you improve / add to the data you will share these changes under the same license". The file's own header names the same license and MDBG as publisher, and credits CEDICT, © 1997, 1998 Paul Andrew Denisowski.

**Credit line.** Each tool answer ends with: `Source: CC-CEDICT <release date>, MDBG and the CC-CEDICT editors, via CC-CEDICT. CC BY-SA 4.0. <link to the word on mdbg.net> (retrieved <release date>) CC-CEDICT continues CEDICT by Paul Andrew Denisowski and is published by MDBG: <download page>. License: https://creativecommons.org/licenses/by-sa/4.0/; this answer is shared under the same license. Adapted: …; changes listed at <this section>`. The date is the release date in the file's header. `SOURCE` in [adapters/cedict/src/normalize.ts](../adapters/cedict/src/normalize.ts) holds the wording. The landing page and the README carry the credit too.

**Share-alike.** Answers are adapted material under CC BY-SA 4.0, and so is the fixture excerpt in `adapters/cedict/fixtures`. Anyone who reuses an answer must keep that license.

**What this project changes.**

- shows the pinyin with tone marks (xué xí) and keeps the file's numbered pinyin (xue2 xi2) as a label on the reading; an erhua `r5` joins the syllable before it, as mdbg.net shows it (huār);
- makes each slash-separated definition a numbered sense, in the file's order;
- moves a `CL:` classifier list out of the senses into the notes of the sense before it, or of the first sense when it comes first;
- shows a definition that is only "Taiwan pr. [...]" as a second reading labelled Taiwan, which also finds the word, and leaves Taiwan pronunciations inside a longer definition as written;
- reformats entries as plain text and structured JSON, with the simplified form as the headword.

**Not included.** Nothing in the file is left out. CC-CEDICT has no frequency data, examples or parts of speech. HanDeDict, CFDICT and other CEDICT-format dictionaries are separate projects and are not served.

**Refresh.** [`.github/workflows/cedict.yml`](../.github/workflows/cedict.yml) rebuilds the database every Wednesday. MDBG publishes a new release most days. The license sets no refresh rule.

**Open with MDBG.** The footer of every mdbg.net page says "Automated or scripted access is prohibited". The license allows hosting the data; the footer governs how the site is used. The weekly job downloads the export file the download page links to, once a week, with a `User-Agent` that names this project. Ask MDBG (https://www.mdbg.net/chinese/dictionary?page=contact) whether that is acceptable before the schedule runs, or refresh by hand from a file downloaded in a browser (`pnpm cedict:build --file <path>`).

## Ordbøkene (Norwegian Bokmål and Nynorsk)

| | |
|---|---|
| Publisher | Universitetet i Bergen and Språkrådet, who own the dictionaries jointly |
| Datasets | Bokmålsordboka (`bm`) and Nynorskordboka (`nn`) |
| Access | Ordbøkene API, `https://ord.uib.no`, open, with no key |
| License | CC BY 4.0, commercial use allowed, API data included ([Ordbøkene copyright page](https://ordbokene.no/nob/about/open-data)) |
| Endpoints | `/nb/mcp` for Bokmålsordboka, `/nn/mcp` for Nynorskordboka |

The copyright page, read on 2026-12-06, says anyone may use, share and build on the dictionaries, commercial use included, and that the license "gjelder både for direkte bruk av innhold og for data hentet gjennom API-et". It allows apps and services built on the API, commercial ones included, as long as they keep to CC BY 4.0. The license link on `ord.uib.no` points to a UiB page that now redirects elsewhere; the copyright page on ordbokene.no is the current text.

**Credit line.** Ordbøkene asks for `Bokmålsordboka / Nynorskordboka, Universitetet i Bergen og Språkrådet, ordbøkene.no, CC-BY 4.0.` in the product that shows the content. Each tool answer ends with: `Source: Bokmålsordboka, Universitetet i Bergen og Språkrådet, via ordbøkene.no. CC BY 4.0. <link to the article> (retrieved <date>)`, with Nynorskordboka on `/nn/mcp`.

**What this project changes.** This project:

- shows each sense's explanations, examples and compound lists, numbered as ordbokene.no numbers them, and numbers a bulleted sub-sense under its parent, such as 1.1;
- puts a cross-reference that stands above the numbered senses, such as "Se: rulle", in the notes of the first sense;
- expands the dictionary's abbreviations with its own `concepts.json`, and writes superscripts, subscripts and fractions as plain characters;
- adds English names for parts of speech, genders and inflected forms;
- reformats entries as plain text and structured JSON.

**Not included.** Fixed expressions (faste uttrykk), etymology, pronunciation and inflection tables. An article whose only content is fixed expressions returns no entry. A lookup reads at most 20 of the articles the search lists, homographs of the typed word first. Ordbøkene has no learner edition, so the learner level returns the same senses as the full level. Every article the API returns is served; ordbokene.no shows articles in every editorial status, so there is no publication flag to filter on.

**Open with Ordbøkene.** Nothing blocks hosting. The API has no published rate limit; requests send a `User-Agent` with this project's URL, and answers are cached for a week. Questions and feedback go to ord@uib.no.

## Wikisłownik (Polish)

| | |
|---|---|
| Publisher | Wikisłownik contributors, hosted by the Wikimedia Foundation |
| Dataset | Polish (`lang_code` `pl`) records of the Kaikki.org wiktextract extraction of the plwiktionary dump |
| Access | Bulk download, `https://kaikki.org/plwiktionary/raw-wiktextract-data.jsonl.gz`, loaded into the D1 database `wikislownik` |
| License | CC BY-SA 4.0, commercial use allowed ([Wikisłownik footer](https://pl.wiktionary.org/wiki/kot), [Wikimedia terms of use](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use), [Kaikki.org](https://kaikki.org/plwiktionary/)) |
| Endpoint | `/pl/mcp` |

Wikisłownik's footer reads "Tekst udostępniany na licencji Creative Commons: uznanie autorstwa, na tych samych warunkach" and links CC BY-SA 4.0. Kaikki.org says its extraction "is made available under the same licenses as Wiktionary - both CC-BY-SA and GFDL". This project uses it under CC BY-SA 4.0.

**Credit line.** Each tool answer ends with: `Source: Wikisłownik dump of <date>, Wikisłownik contributors, via Kaikki.org and wiktextract. CC BY-SA 4.0. <link to the word on pl.wiktionary.org> (retrieved <date>)`, then the license link, a pointer to the page history for authors, and a link to this section. The date is the dump date Kaikki.org names, not the day of the lookup.

**Share-alike.** Answers are adapted material under CC BY-SA 4.0, and so are the recorded fixtures in `adapters/wikislownik/fixtures`. Anyone who reuses an answer must keep that license.

**What this project changes.**

- keeps only the Polish section of each page;
- reformats entries as plain text and structured JSON, with English names for parts of speech, grammatical tags and form labels;
- assigns each synonym and translation to the senses its number range names;
- strips the leading comma the extractor leaves on some form-of definitions;
- shows each usage note once per entry instead of under every sense, and leaves out "zobacz też" navigation notes;
- appends the citation to each quoted example, and drops the word "table" that the extractor puts in place of a citation for examples taken from tables.

**Not included.** Pronunciation, audio, etymology, related words, antonyms, hypernyms, proverbs, images and inflection tables. Translations other than English, German, French, Spanish, Italian, Ukrainian, Russian and Czech. Inflected forms are used only to find the entry and name the matched form.

**Refresh.** [`.github/workflows/wikislownik.yml`](../.github/workflows/wikislownik.yml) rebuilds the database on the 4th of each month from the newest extraction. Kaikki.org extracts roughly monthly. The license sets no refresh rule.

**Other Polish sources checked on 2026-12-06.**

- *Wielki słownik języka polskiego PAN* (wsjp.pl, IJP PAN): no license or terms of use on the site, only "Copyright© Instytut Języka Polskiego PAN". `robots.txt` sets `Crawl-delay: 300` and disallows `/szukaj`. Not served. Permission would come from Instytut Języka Polskiego PAN, ijp@ijppan.pl.
- *sjp.pl*: the inflection list is GPL 2, LGPL 2.1, CC BY 4.0 or Apache 2.0, at the user's choice ([sjp.pl/sl/odmiany](https://sjp.pl/sl/odmiany/)). The definitions carry no license, only "© Zespół SJP.PL". Not served.
- *plWordNet (Słowosieć)*: free for commercial use under a license modeled on the Princeton WordNet license ([slowosiec.pl](https://slowosiec.pl/en/about#license)). A candidate for synonyms and relations later. It has no inflection.
- *Wikidata lexemes*: CC0, but only 5,180 Polish lexemes.
- *PoliMorf*: inflection only, 2-clause BSD ([zil.ipipan.waw.pl/PoliMorf](https://zil.ipipan.waw.pl/PoliMorf)).

**Open with the publisher.** None. CC BY-SA 4.0 needs no permission.
