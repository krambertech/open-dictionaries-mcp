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
