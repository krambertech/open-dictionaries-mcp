# Open Dictionaries MCP

Hosted MCP servers for open dictionaries: one Cloudflare Worker, one endpoint per dictionary. Sõnaveeb (Estonian) is the first. Read [docs/architecture.md](docs/architecture.md) before you change how data moves from a source to a tool answer.

## Done means `pnpm verify` passes

`pnpm verify` runs formatting, lint, the agent-doc check, typecheck, every test and a Worker deploy dry run. CI runs the same steps. `pnpm fix` formats and applies safe lint fixes. A task is done when `pnpm verify` passes and a test shows the new behaviour.

## Where code goes

| Path | Holds | Imports |
|---|---|---|
| `packages/core` | `defineTool`, the MCP server, card primitives, `Attribution`, `Level`, the shared `Entry` | zod, the MCP server SDK |
| `adapters/<slug>` | One source: its answer schemas, rendering and tools, or a mapping to `Entry`. `fetch` is passed in. | core, zod |
| `apps/worker` | Routes, secrets, hosting | anything |
| `apps/site` | The website: home, a page per dictionary, docs. Built by Astro and served by the Worker as static assets. | astro, no workspace package |

Lint enforces the import column. When a rule blocks you, the code belongs in another layer.

## Write no comments

Lint rejects every comment except tool directives that state a reason. Put the reason in a name, a type, a test, or the doc that owns the decision. [CODING_STANDARDS.md](CODING_STANDARDS.md) has the rest of the code rules.

## Show only what the source publishes

Every adapter returns only what the dictionary's own website shows. For Sõnaveeb that means `public` plus `wwUnif` at the full level and `public` plus `wwLite` at the learner level, checked on each lexeme, definition and example, and `lexemePublic` on each translation; [docs/architecture.md](docs/architecture.md#show-only-what-sõnaveeb-shows) lists the items that carry the flags differently. Every answer carries its `Attribution`. [docs/data-sources.md](docs/data-sources.md) has each source's license and credit line.

## Add a dictionary

Follow [the add-dictionary skill](.agents/skills/add-dictionary/SKILL.md). It starts with the license, because a source whose terms do not allow hosted use cannot be served.

## Prove it works

Tests call the public seam: the MCP client for core and the Worker, each tool's `call` or `Dictionary.lookup` for adapters. They use recorded fixtures and an injected `fetch`, never the network. `pnpm test:contract` checks the live Ekilex API and needs `EKILEX_API_KEY`; it skips without one. With `pnpm dev` running, `pnpm try <word> [--tool <name>]` calls the real tool and prints what a client sees.

## Open a pull request

Fill [the template](.github/pull_request_template.md) and run `pnpm pr:check <body file> "<title>"` before opening it. CI runs the same check on every edit. A change to source code needs a real `pnpm try` call in Tool output and a `Review:` line.

## Deploy

A merge to `main` deploys `apps/worker` to `dict.lymi.app` once CI passes, so merge only what is ready to go live. Do not run `wrangler deploy` by hand while that job works. [docs/architecture.md](docs/architecture.md#hosting) has the details.

## Secrets

`EKILEX_API_KEY` is the only Worker secret. CI holds a Cloudflare deploy token as the `CLOUDFLARE_API_TOKEN` repository secret. Locally it lives in `apps/worker/.dev.vars`, which git ignores. In production it is a Worker secret. Never print it, log it, or write it into a file that git tracks.
