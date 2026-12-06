---
name: add-dictionary
description: Add another dictionary to open-dictionaries-mcp, from the license check to a served endpoint. Use when asked to add, support or serve a new dictionary or language, such as JMdict, Ordbøkene or Wielki słownik języka polskiego.
---

# Add a dictionary

A dictionary is done when its endpoint answers `pnpm try` with only what the source publishes, every answer ends with the source's credit line, and `pnpm verify` passes. [adapters/sonaveeb](../../../adapters/sonaveeb) is the reference for every step.

## 1. Clear the license

Read the source's own terms, not a summary of them. Walk this tree:

```
Do the terms allow a hosted service to redistribute the content, commercial use included?
├── No, or they do not say → stop. Report the terms you read and the question for the publisher.
└── Yes
    ├── Share-alike (CC BY-SA, ODbL)? → answers stay under that license; say so in the credit line.
    ├── Access needs a personal key or account? → check whether one key may serve everyone; if the terms are silent, add it to "Open with <publisher>".
    └── Bulk download only? → the adapter reads a prepared file; record how it gets updated in docs/architecture.md.
```

Add the source to [docs/data-sources.md](../../../docs/data-sources.md) in the shape of the Sõnaveeb section: the table, the credit line, what this project changes, what is not included, and what is open with the publisher. The step is done when that section links to the license text.

## 2. Record fixtures

Save real responses, unchanged, in `adapters/<slug>/fixtures`, with a README that names the source and its license. Cover a plain headword, an inflected or alternate form, homonyms, a word with unpublished parts, and a word the source does not have. Write a recorder next to [scripts/record-fixtures.mjs](../../../scripts/record-fixtures.mjs) that reads any key from the environment.

## 3. Write the adapter

The dictionary owns its answers: list what the source's own site shows for a word and give each kind of question its own tool. Copy the layout of `adapters/sonaveeb`:

- `src/schemas.ts` parses only the fields you use, and accepts `null` and missing arrays.
- `src/answers.ts` holds the zod schema of each tool's answer, shaped after the source.
- `src/normalize.ts` maps a response to those answers and drops everything the source's own site does not show.
- `src/render.ts` turns each answer into Markdown with `renderCard` and the card blocks from core.
- `src/index.ts` exports `create<Name>({ fetch, now, ...secrets })`, which returns a `DictionaryEndpoint` whose tools come from `defineTool`, each with examples that find something.

Every answer carries an `Attribution` with a link to the word on the source's own site. Test through each tool's `call` against the fixtures: senses in the source's order, unpublished content left out, the matched form, the attribution, an empty answer for a miss, and `DictionaryUnavailable` for an error status. Add a contract test that skips without the key.

[docs/architecture.md](../../../docs/architecture.md#answers-what-is-shared-and-what-each-dictionary-owns) says what core shares. A new card block belongs in core only when a second dictionary needs it.

## 4. Serve it

- Route `/<slug>/mcp` in [apps/worker/src/app.ts](../../../apps/worker/src/app.ts). The slug is the dictionary's name in lowercase ASCII, such as `/jmdict/mcp`, so two dictionaries for one language never collide. The same slug names the website page and the server in client configs.
- Add each new secret to `secrets.required` in `apps/worker/wrangler.jsonc`, to the `Secrets` interface, and to the contract workflow.
- Add a Worker test that lists the tools over HTTP, and a row in the README's dictionary table.
- Add the dictionary to the website:
  1. An entry in [the site catalog](../../../apps/site/src/data/catalog.ts). It builds the dictionary's page, its setup steps and its row on the home page. Its example questions must be ones a real `pnpm try` call answers. Its tool list must match what the endpoint serves; a Worker test checks this. Its `credits` is the anchor of its section in the Data and licenses page.
  2. A `--<slug>` colour token in [global.css](../../../apps/site/src/styles/global.css).
  3. A `/<language code> /<slug> 301` line in [_redirects](../../../apps/site/public/_redirects).
  4. A section in [the Data and licenses page](../../../apps/site/src/content/docs/data.md).
  5. A row in the servers table of [the docs home](../../../apps/site/src/content/docs/index.md).
  6. Run `pnpm icons:build`, which draws the server's icon from the catalog entry and the colour. The Worker serves it at `/icons/<slug>.svg`.
  7. Run `pnpm og:build`, which draws the page's share image at `public/og/<slug>.png`.

  Both build scripts need macOS, for its Japanese and Chinese fonts, and librsvg (`brew install librsvg`).

## 5. Prove it

Run `pnpm verify` and `pnpm test:contract`. Start the Worker with `pnpm dev` and run `pnpm try` on a headword, an inflected form and a miss, and `pnpm try <word> --tool <name>` for each other tool. Paste those calls into the pull request's Tool output section, and fill its Source data section from step 1.
