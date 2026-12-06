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
