# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People learning a language, Estonian first and Japanese next, who already use an AI assistant such as Claude or ChatGPT. They want answers about words that come from a real dictionary rather than from the model's memory. Most are not developers. They arrive at a dictionary page, copy one URL, and paste it into their assistant's connector settings. Developers who use MCP in VS Code, Grok Build (formerly Cursor) or Claude Code are a second audience and need only the URL and a config snippet.

## Product Purpose

Open Dictionaries MCP serves open dictionaries as hosted, authless MCP servers, one endpoint per dictionary, from one Cloudflare Worker. A person adds a dictionary by pasting its URL. Success: the assistant answers "what does *majas* mean?" with the dictionary's own senses, examples and a credit line linking to the source.

## Positioning

The answers carry only what the source dictionary publishes, with its credit on every answer. The project adds no account, no API key and no data of its own. It is open source (MIT) and run by one maintainer.

## Operating Context

- The site is `https://dict.lymi.app`, a subdomain of the flashcard app Lymi. It has no full Lymi branding and shares no code or cookies with Lymi, but it says clearly that Lymi made it and links to https://lymi.app.
- `/` lists the dictionaries. `/<lang>` (first `/et`) shows the endpoint URL, setup steps for Claude, ChatGPT, VS Code, Grok Build and Claude Code, what the tools do, an example answer, and the license and credit.
- Pages are server-rendered HTML from the Worker with inline CSS and no client framework, so they cost little CPU.
- The site is built for many dictionaries from the start: every page reads from one catalog, and the home page invites suggestions.
- Registry listings follow: the official MCP registry, Smithery, Glama, possibly the Claude connector directory.

## Capabilities and Constraints

- Sõnaveeb (Estonian, Eesti Keele Instituut, CC BY 4.0) is live at `/et/mcp` with `lookup_word`. `get_word_forms` and `search_words` are planned, not built.
- JMdict (Japanese, EDRDG, CC BY-SA 4.0) is being added.
- Every page carries each source's credit line from `docs/data-sources.md`.
- No dictionary's own logo or branding is used unless its license allows it. EKI's and EDRDG's marks are not used.
- The service is early access: EKI has not yet answered about load and a shared key.

## Brand Commitments

- Name: Open Dictionaries MCP. Plain, direct, concise voice. No hype.
- Search indexing is on from the first deploy (Kateryna, 2026-12-06).
- "Made by Lymi", linked to https://lymi.app, in the footer of every page and in the structured data (Kateryna, 2026-12-06).
- Copy is plain language for people using AI assistants first. It also uses the terms developers search for: MCP server, Model Context Protocol, remote MCP endpoint, Streamable HTTP, Ekilex API, open source.

## Evidence on Hand

- Real tool output from `pnpm try` (for example "majas" resolving to maja with senses and the credit line).
- No users, testimonials, usage numbers or press. None may be invented.

## Product Principles

1. The source dictionary is the authority; the project is a pipe with good manners.
2. Credit travels with every answer and every page.
3. One URL to copy is the whole setup for most people.
4. Small, fast, free to run.
