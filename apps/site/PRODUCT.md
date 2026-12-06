# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro, built to static HTML in `apps/site` and served by the `apps/worker` Worker as static assets at `dict.lymi.app` (Kateryna, 2026-12-06). Docs are Markdown. Each dictionary is one catalog entry. Pages ship JavaScript only where an interaction needs it.

## Users

People learning a language who already use an AI assistant such as Claude or ChatGPT. They want answers about words that come from a real dictionary rather than from the model's memory. Most are not developers. They arrive at a dictionary page, copy one URL, and paste it into their assistant's connector settings.

Developers who use MCP in VS Code, Cursor or Claude Code are a second audience. They need the URL, a config snippet and the technical docs.

## Product Purpose

Open Dictionaries serves open dictionaries as hosted, authless MCP servers, one endpoint per dictionary, from one Cloudflare Worker. A person adds a dictionary by pasting its URL. Success: the assistant answers "what does *majas* mean?" with the dictionary's own senses, examples and a credit line linking to the source.

## Positioning

The answers carry only what the source dictionary publishes, with its credit on every answer. The project adds no account, no API key and no data of its own. It is open source (MIT).

## Operating Context

- The site is `https://dict.lymi.app`, a subdomain of the flashcard app Lymi. It shares no code or cookies with Lymi.
- `/` lists the dictionaries. `/<slug>` shows one dictionary: what it is, its endpoint URL, setup steps that change with the chosen assistant, what the tools do, an example answer, and the license and credit. `/docs` holds the technical documentation.
- The site is built for many dictionaries: every list and page reads from one catalog.
- Registry listings follow: the official MCP registry, Smithery, Glama, possibly the Claude connector directory.

## Capabilities and Constraints

- Sõnaveeb (Estonian, Eesti Keele Instituut, CC BY 4.0) is live at `/sonaveeb/mcp`; `/et/mcp`, its first address, still works.
- JMdict (Japanese, EDRDG, CC BY-SA 4.0) is live (Kateryna, 2026-12-06) and is served at `/jmdict/mcp`. EDRDG's licence asks for its acknowledgement on each screen that shows its words.
- Wikisłownik, Bokmålsordboka, Nynorskordboka, Lexin and the French, German and Spanish Wiktionaries are live. CC-CEDICT (Chinese) is waiting on its data file. [The site catalog](src/data/catalog.ts) is the current list.
- Every server has `lookup_word`. Sõnaveeb also has `get_word_forms`, `get_collocations` and `get_related_words`, and JMdict has `lookup_kanji`.
- No dictionary's own logo or branding is used. EKI's, EDRDG's and Wikimedia's marks are not used.
- The service is early access.

## Brand Commitments

- Name: Open Dictionaries. Plain, direct, concise voice. No hype and no marketing language.
- Lymi made it, and the site says so. No full Lymi branding, but a visible Lymi callout on the home page and on every dictionary page, plus "Made by Lymi" in the footer and the structured data (Kateryna, 2026-12-06). Lymi is a flashcard app: the callout's honest pitch is keeping the words you look up as flashcards.
- Search indexing is on from the first deploy.
- Copy is plain language for people using AI assistants first, and also uses the terms developers search for: MCP server, Model Context Protocol, remote MCP endpoint, Streamable HTTP, open source.
- The earlier session's first logo, a dark tile with a bookmark ribbon, a headword bar and two sense lines, is liked; other directions are open. Each dictionary also gets its own mark.

## Evidence on Hand

- Real tool output from `pnpm try` (for example "majas" resolving to maja with senses and the credit line).
- No users, testimonials, usage numbers or press. None may be invented.

## Product Principles

1. The source dictionary is the authority. The project adds no content: it filters, reformats and credits.
2. Credit travels with every answer and every page.
3. One URL to copy is the whole setup for most people.

## Accessibility & Inclusion

WCAG 2.2 AA. Text in a dictionary's language carries its `lang`. Motion respects `prefers-reduced-motion`.
