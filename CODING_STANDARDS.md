# Coding standards

Lint, types and tests enforce most of these rules. This file says why, so you can apply them where no rule reaches.

## Write no comments

`open-dictionaries/no-comments` rejects every comment. A comment explains code that failed to explain itself, and it goes stale without failing a check. Put the reason where it stays true:

- What a value means goes in its name or its type.
- Why the code behaves a certain way goes in a test whose name states the behaviour.
- Why the project made a decision goes in [docs/architecture.md](docs/architecture.md) or [docs/data-sources.md](docs/data-sources.md).

Three directives are allowed, because tools need them and each one carries its reason:

- `// oxlint-disable-next-line <rule> -- <reason>`
- `// @ts-expect-error <reason>`
- `/// <reference ... />` and `/* @__PURE__ */`

File-wide `oxlint-disable` and `@ts-ignore` are rejected.

## Parse at the boundary

Source data enters through zod schemas in the adapter's `schemas.ts`. Parse once, at the `fetch` call, and pass typed values from there. Schemas accept `null` and missing arrays, because Ekilex sends both, and turn them into `[]`. Types come from schemas with `z.infer`. Do not write a type by hand next to a schema.

## Keep adapters pure

An adapter takes `fetch` and `now` as arguments and has no other side effects. That is what lets a test run a lookup against recorded responses. Mapping functions such as `toEntry` take data and return data.

## Name things for the domain

Use the dictionary's own terms where they have one meaning: lexeme, sense, headword, homonym, paradigm, form. Use one name per thing across code, tests and docs. Files are kebab-case. Exports are named. Only the Worker entry and Vitest configs use a default export.

## Fail plainly

When a source answers with an error status, throw `DictionaryUnavailable` with the status. When a word has no entry, return `[]` and let the tool say so. Do not retry or cache in adapters. The Worker owns both.

## Test behaviour

A test name states what a user or a caller sees. Assert on the output of the public seam, not on internal calls. A new behaviour needs a test that fails without it.
