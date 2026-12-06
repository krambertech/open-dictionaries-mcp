# Data sources

Every dictionary served here has a license that allows hosted, commercial reuse with attribution. This page is the record of each one: its terms, the credit it asks for, and what this project changes.

## Sõnaveeb (Estonian)

| | |
|---|---|
| Publisher | Eesti Keele Instituut (EKI) |
| Dataset | EKI ühendsõnastik, dataset code `eki`; word forms from EKI eesti keele morfoloogiline andmebaas; collocations from Eesti keele naabersõnade sõnastik 2019 |
| Access | Ekilex API, `https://ekilex.ee`, with a free personal API key |
| License | CC BY 4.0, commercial use allowed ([Sõnaveeb terms](https://sonaveeb.ee/regulations)) |
| Endpoint | `/sonaveeb/mcp` (and `/et/mcp`, its first address) |

**Credit line.** Each tool answer ends with: `Source: <dataset>, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0. <link to the word> (retrieved <date>)`. The dataset is the one the answer comes from: EKI ühendsõnastik 2026 for `lookup_word` and `get_related_words`, EKI eesti keele morfoloogiline andmebaas for `get_word_forms`, and Eesti keele naabersõnade sõnastik 2019 for `get_collocations`. `renderSource` in [packages/core/src/render.ts](../packages/core/src/render.ts) writes it from the answer's `Attribution`.

**What this project changes.** CC BY 4.0 asks that changes are stated. This project:

- keeps only what Sõnaveeb publishes, using the `public`, `wwUnif`, `wwLite` and `lexemePublic` flags, as [docs/architecture.md](architecture.md#show-only-what-sõnaveeb-shows) sets out item by item;
- splits a word into four answers: senses, word forms, collocations and related words;
- leaves out etymology, secondary collocations, images and audio;
- shows at the learner level only the synonyms marked `lexemePublic`, because the API data does not reproduce the learner view's list, and keeps Ekilex's sense numbers where the learner view renumbers them;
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
| Endpoint | `/jmdict/mcp` |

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

**Not included.** Glosses in German, French, Russian and the other languages of the full JMdict file, which have separate copyright. ENAMDICT, which is a separate file. KANJIDIC2 has its own section below.

**Open with EDRDG.** Nothing blocks hosted use. The licence suggests a donation when use brings a financial return; this project brings none today.

## KANJIDIC2 (Japanese kanji)

| | |
|---|---|
| Publisher | Electronic Dictionary Research and Development Group (EDRDG) |
| Dataset | KANJIDIC2, 13,108 kanji from JIS X 0208, JIS X 0212 and JIS X 0213 |
| Access | Bulk download, `https://www.edrdg.org/kanjidic/kanjidic2.xml.gz`, 1.5 MB, rebuilt daily by EDRDG |
| License | CC BY-SA 4.0, commercial use allowed ([EDRDG licence statement](https://www.edrdg.org/edrdg/licence.html), read 2026-12-06), with the special conditions in its section 8 |
| Endpoint | `/jmdict/mcp`, tool `lookup_kanji` |

**What the licence asks.** KANJIDIC2 is one of the files the EDRDG licence statement covers, so everything under JMdict above applies: credit on every answer with links to the licence and the project page, answers under CC BY-SA 4.0, and an update at least once a month. The project page the licence names is `https://www.edrdg.org/wiki/index.php/KANJIDIC_Project`. KANJIDIC2 loads into the same D1 database in the same weekly refresh as JMdict, so it is never older than JMdict.

Section 8 of the licence adds that several people keep the copyright of material in the file: Jack Halpern for the SKIP codes, Christian Wittern and Koichi Yasuoka for the pinyin, Urs App for the Four Corner codes and the Morohashi data, Mark Spahn and Wolfgang Hadamitzky for their descriptors, Charles Muller for the Korean readings, and Joseph De Roo for the De Roo codes. The [KANJIDIC project page](https://www.edrdg.org/wiki/KANJIDIC_Project.html) says the SKIP codes are now under CC BY-NC-SA 4.0, which does not allow commercial use. None of that material is served, and the test fixture leaves the SKIP codes out.

**Credit line.** Each kanji in an answer ends with `Source: KANJIDIC2 <date of creation>, Electronic Dictionary Research and Development Group, via KANJIDIC2. CC BY-SA 4.0. <link to the kanji on WWWJDIC> (retrieved <date of creation>) KANJIDIC2 is the property of the EDRDG and is used in conformance with the Group's licence: <licence link>. Project: <project link>. License: https://creativecommons.org/licenses/by-sa/4.0/. Adapted: Japanese readings, English meanings, stroke count, grade, JLPT level and frequency only; changes listed at <this section>`. `KANJIDIC_SOURCE` in [adapters/jmdict/src/kanji.ts](../adapters/jmdict/src/kanji.ts) holds the wording. The WWWJDIC link is the one WWWJDIC gives as a kanji's direct URL, such as `wwwjdic?1MKU65e5` for 日.

**What this project changes.** This project:

- serves the on readings, kun readings, nanori, English meanings, the first stroke count, the grade, the JLPT level and the frequency rank, and nothing else;
- keeps the first stroke count only, which KANJIDIC2 marks as the accepted one, and leaves out the common miscounts that follow it;
- names each grade in words, such as "jōyō kanji, taught in secondary school" for grade 8, and states that the JLPT level is from the four-level test used before 2010;
- reformats each kanji as plain text and structured JSON.

**Not included.** Meanings in French, Spanish and Portuguese, which other people compiled. Pinyin, Korean and Vietnamese readings. Codepoints, radicals, variants, radical names, dictionary index numbers and query codes, SKIP codes among them. The current N1 to N5 JLPT levels, which KANJIDIC2 does not have: no official kanji list exists for them.

**Open with EDRDG.** Nothing blocks hosted use.

## CC-CEDICT (Chinese)

| | |
|---|---|
| Publisher | MDBG, with the CC-CEDICT editors; a continuation of CEDICT by Paul Andrew Denisowski |
| Dataset | CC-CEDICT, Chinese–English, simplified and traditional forms with Mandarin pinyin |
| Access | Bulk download, `https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz`, loaded into the D1 database `cedict` |
| License | CC BY-SA 4.0, commercial use allowed ([MDBG CC-CEDICT page](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), [CC-CEDICT wiki](https://cc-cedict.org/wiki/), read 2026-12-06) |
| Endpoint | `/cedict/mcp` |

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

**Refresh.** By hand, from a file downloaded in a browser: `pnpm cedict:build --file <path>`, then `pnpm cedict:load --remote`. MDBG publishes a new release most days. The license sets no refresh rule.

**Open with MDBG.** The footer of every mdbg.net page says "Automated or scripted access is prohibited". The license allows hosting the data; the footer governs how the site is used. So the build has no download step, and nothing fetches from mdbg.net on a schedule. Asked MDBG (https://www.mdbg.net/chinese/dictionary?page=contact) whether a weekly download of the export file, with a `User-Agent` that names this project, is acceptable. Until they answer, the data is refreshed by hand.

## Ordbøkene (Norwegian Bokmål and Nynorsk)

| | |
|---|---|
| Publisher | Universitetet i Bergen and Språkrådet, who own the dictionaries jointly |
| Datasets | Bokmålsordboka (`bm`) and Nynorskordboka (`nn`) |
| Access | Ordbøkene API, `https://ord.uib.no`, open, with no key |
| License | CC BY 4.0, commercial use allowed, API data included ([Ordbøkene copyright page](https://ordbokene.no/nob/about/open-data)) |
| Endpoints | `/bokmalsordboka/mcp` for Bokmålsordboka, `/nynorskordboka/mcp` for Nynorskordboka |

The copyright page, read on 2026-12-06, says anyone may use, share and build on the dictionaries, commercial use included, and that the license "gjelder både for direkte bruk av innhold og for data hentet gjennom API-et". It allows apps and services built on the API, commercial ones included, as long as they keep to CC BY 4.0. The license link on `ord.uib.no` points to a UiB page that now redirects elsewhere; the copyright page on ordbokene.no is the current text.

**Credit line.** Ordbøkene asks for `Bokmålsordboka / Nynorskordboka, Universitetet i Bergen og Språkrådet, ordbøkene.no, CC-BY 4.0.` in the product that shows the content. Each tool answer ends with: `Source: Bokmålsordboka, Universitetet i Bergen og Språkrådet, via ordbøkene.no. CC BY 4.0. <link to the article> (retrieved <date>)`, with Nynorskordboka on `/nynorskordboka/mcp`.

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
| Endpoint | `/wikislownik/mcp` |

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

## Lexin (Swedish)

| | |
|---|---|
| Publisher | Institutet för språk och folkminnen (Isof). Lexin is run by Isof and Kungliga tekniska högskolan. |
| Dataset | Lexin: Svenska ord, Lexin's Swedish dictionary, 4th version, revised at Göteborgs universitet for Isof (Isof resource `ext0305`) |
| Access | Bulk download, `https://sprakresurser.isof.se/lexin/svenska/swe_swe.xml` (28.5 MB), loaded into the D1 database `lexin` |
| License | CC BY 4.0, commercial use allowed ([Isof download page](https://sprakresurser.isof.se/lexin/svenska/), [metadata.xml](https://sprakresurser.isof.se/lexin/svenska/metadata.xml), [license text](https://creativecommons.org/licenses/by/4.0/)) |
| Endpoint | `/lexin/mcp` |

The Isof page and its `metadata.xml` read "Creative Commons Attribution 4.0 International (CC BY 4.0)". The file was published 2020-03-09; the copy read on 2026-12-06 has `Last-Modified: Thu, 01 Oct 2026`. `isof.se/lexin` redirects to Lexin's own site, [lexin.nada.kth.se/lexin](https://lexin.nada.kth.se/lexin/), which shows this edition.

**Not the Språkbanken download.** Språkbanken also offers Lexin, as `LEXIN.zip` on [sprakbanken.se/resurser/lexin](https://sprakbanken.se/resurser/lexin), marked CC BY 4.0 there and in its DataCite record ([10.23695/zkzz-bm37](https://doi.org/10.23695/zkzz-bm37)). That file is the 2nd edition, exported in 2001, and the `lexin_licens.txt` inside the zip, dated 2002, forbids publishing or redistributing it. The text calls itself preliminary until August 2002 and defers to Språkbanken's site after that, so the web page probably governs, but the two conflict and the 2nd edition is not what Lexin shows today. This project uses only Isof's file.

**Credit line.** Each tool answer ends with: `Source: Lexin: Svenska ord, 4th version, file of <date>, Institutet för språk och folkminnen (Isof), via Lexin. CC BY 4.0. <link to the word on lexin.nada.kth.se> (retrieved <date>)`, then the license link, a note that the revision was made at Göteborgs universitet for Isof, and a link to this section. The date is the file's `Last-Modified` date, not the day of the lookup.

**What this project changes.**

- reformats entries as plain text and structured JSON, with English names for parts of speech and form labels;
- puts the pronunciation and the inflected forms at the top of the first sense's notes, and constructions, explanations, opposites, compounds and expressions in each sense's notes;
- numbers each sub-sense (Lexin's `Cycle`, shown with `°`) under its sense, as 1.1, 2.1, and puts its qualifier, such as "även", in parentheses before the definition;
- uses Lexin's description of the word as the definition when a sense has none, as for interjections;
- drops the `<i>` tags Lexin puts around mentioned words, and the `|` marks at compound boundaries;
- turns an article that only points to another word ("hr, se herr") into a form of that word, so "hr" returns herr, labelled "another form".

**Not included.** Pronunciation audio, pictures, animations, theme links, word frequency ranks and Lexin's internal ids. Lexin is a dictionary for learners, so the learner level returns the same senses as the full level.

**Matching.** A lookup matches the forms each article lists in its search index, the way Lexin's own search does: the headword, its inflected and genitive forms, spelling variants, abbreviations, and compounds listed under another word. "aktiebolag" returns aktiebolag, then bolag, which lists it as a compound.

**Refresh.** [`.github/workflows/lexin.yml`](../.github/workflows/lexin.yml) rebuilds the database on the 5th of each month from Isof's file. Isof does not say how often it updates the file. The license sets no refresh rule.

**Open with the publisher.** None. CC BY 4.0 needs no permission. Questions go to sprakteknologi@isof.se.

## Wiktionary editions

Three native-language editions of Wiktionary, read from the Kaikki.org extraction and served by one shared adapter, `adapters/wiktionary`. Each edition is its own dictionary with its own endpoint and D1 database.

| Edition | Language | Dataset | Endpoint | Database |
|---|---|---|---|---|
| [Wiktionnaire](https://fr.wiktionary.org) | French | `lang_code` `fr` records of `https://kaikki.org/frwiktionary/raw-wiktextract-data.jsonl.gz` | `/wiktionnaire/mcp` | `wiktionary-fr` |
| [German Wiktionary](https://de.wiktionary.org) | German | `lang_code` `de` records of `https://kaikki.org/dewiktionary/raw-wiktextract-data.jsonl.gz` | `/wiktionary-de/mcp` | `wiktionary-de` |
| [Wikcionario](https://es.wiktionary.org) | Spanish | `lang_code` `es` records of `https://kaikki.org/eswiktionary/raw-wiktextract-data.jsonl.gz` | `/wikcionario/mcp` | `wiktionary-es` |

| | |
|---|---|
| Publisher | Each edition's contributors, hosted by the Wikimedia Foundation |
| Access | Bulk download, rebuilt monthly into D1 |
| License | CC BY-SA 4.0, commercial use allowed ([Wikimedia terms of use](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use), [Kaikki.org French](https://kaikki.org/frwiktionary/), [German](https://kaikki.org/dewiktionary/), [Spanish](https://kaikki.org/eswiktionary/)) |

Read on 2026-12-06:

- Wiktionnaire's footer: "Les définitions et autres textes sont disponibles sous licence Creative Commons attribution partage à l'identique", linking CC BY-SA 4.0 ([fr.wiktionary.org/wiki/chat](https://fr.wiktionary.org/wiki/chat)).
- German Wiktionary's footer: "Der Text ist unter der Lizenz Creative Commons Namensnennung – Weitergabe unter gleichen Bedingungen 4.0 Unported verfügbar" ([de.wiktionary.org/wiki/Haus](https://de.wiktionary.org/wiki/Haus)).
- Wikcionario's footer: "El texto está disponible bajo la Licencia Creative Commons Atribución-CompartirIgual 4.0" ([es.wiktionary.org/wiki/casa](https://es.wiktionary.org/wiki/casa)).
- Each Kaikki.org edition page: "This data is made available under the same licenses as Wiktionary - both CC-BY-SA and GFDL."
- The Wikimedia terms of use let reusers comply with CC BY-SA 4.0 or GFDL, and allow attribution "through hyperlink (where possible) or URL to the article". This project uses CC BY-SA 4.0.

**Credit line.** Each tool answer ends with: `Source: <edition> dump of <date>, <edition> contributors, via Kaikki.org and wiktextract. CC BY-SA 4.0. <link to the word on <code>.wiktionary.org> (retrieved <date>)`, then the license link, a pointer to the page history for authors, and a link to this section. The date is the dump date Kaikki.org names.

**Share-alike.** Answers are adapted material under CC BY-SA 4.0, and so are the recorded fixtures in `adapters/wiktionary/fixtures`.

**What this project changes.**

- keeps only the records in the edition's own language: the French edition's French words, not its English or German ones;
- serves each section of a page (one part of speech or one etymology) as its own entry, numbered in page order as homonyms;
- folds form-of pages ("Pluriel de chat", "Genitiv Singular des Substantivs Haus", "Primera persona del singular … de comer") into the headword they point to: the form finds that headword and is named as the matched form, and the form-of page's own examples are left out;
- reads forms from each headword's inflection or conjugation table to find the headword and name the matched form, keeping single-word forms only: it strips the subject pronoun from French and German conjugations ("nous mangeons", "ich gehe") and the reflexive pronoun from Spanish ones ("se lavó"), and leaves out compound tenses;
- takes person and number in French conjugations from the subject pronoun, because the extraction does not tag them;
- names the Spanish simple past ("comí") as the preterite, because the extraction tags it as the present perfect;
- reformats entries as plain text and structured JSON, with English names for parts of speech, grammatical tags and form labels;
- assigns each synonym and translation to the senses its number names, and numbers Wiktionnaire's senses in page order, because that edition does not number them: a sub-sense takes its parent's number and a letter ("3a"), and a sense with no definition still counts;
- shows a sub-sense with its own definition only, where the extraction repeats the parent's definition before it;
- appends the citation to each quoted example;
- matches a typewriter apostrophe to a typographic one and back ("aujourd'hui" finds aujourd’hui, the spelling Wiktionnaire uses in titles), and tries a capital first letter, so "haus" finds Haus.

**Not included.** Pronunciation, audio, etymology, related words, antonyms, hypernyms, idioms, images and inflection tables. Synonyms and translations not tied to a sense number. Translations other than English, German, French, Spanish, Italian, Ukrainian, Russian and Czech.

**Size.** Measured on 2026-12-06 by loading each build into SQLite:

| Edition | Dump | Entries | Forms | Database |
|---|---|---|---|---|
| Wiktionnaire | 2026-10-01 | 564,053 | 2,484,880 | 566 MB |
| German Wiktionary | 2026-11-01 | 191,554 | 981,044 | 397 MB |
| Wikcionario | 2026-11-01 | 147,694 | 988,713 | 134 MB |

D1 allows 10 GB per database on Workers Paid and 500 MB on the free plan, so Wiktionnaire needs Workers Paid even on its own.

**Refresh.** [`.github/workflows/wiktionary.yml`](../.github/workflows/wiktionary.yml) rebuilds each database on the 6th of each month from the newest extraction. The license sets no refresh rule.

**Open with the publisher.** None. CC BY-SA 4.0 needs no permission.
