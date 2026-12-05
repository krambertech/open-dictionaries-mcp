# Open Dictionaries MCP

Hosted MCP servers for open dictionaries: one Cloudflare Worker, one endpoint per dictionary. Sõnaveeb (Estonian) is the first. Read [docs/architecture.md](docs/architecture.md) before you change how data moves from a source to a tool answer.

## Done means `pnpm verify` passes

`pnpm verify` runs formatting, lint, the agent-doc check, typecheck, every test and a Worker deploy dry run. CI runs the same steps. `pnpm fix` formats and applies safe lint fixes. A task is done when `pnpm verify` passes and a test shows the new behaviour.

## Where code goes

| Path | Holds | Imports |
|---|---|---|
| `packages/core` | `Entry` schemas, the `Dictionary` interface, the MCP server and its tools, text rendering | zod, the MCP server SDK |
| `adapters/<slug>` | One source mapped to `Entry`. `fetch` is passed in. | core, zod |
| `apps/worker` | Routes, secrets, hosting | anything |

Lint enforces the import column. When a rule blocks you, the code belongs in another layer.

## Write no comments

Lint rejects every comment except tool directives that state a reason. Put the reason in a name, a type, a test, or the doc that owns the decision. [CODING_STANDARDS.md](CODING_STANDARDS.md) has the rest of the code rules.

## Show only what the source publishes

Every adapter returns only what the dictionary's own website shows. For Sõnaveeb that means `public` plus `wwUnif` at the full level and `public` plus `wwLite` at the learner level, checked on each lexeme, definition and example, and `lexemePublic` on each translation. Every `Entry` carries its `Attribution`. [docs/data-sources.md](docs/data-sources.md) has each source's license and credit line.

## Add a dictionary

1. Add the source to [docs/data-sources.md](docs/data-sources.md) with its license. Stop if it does not allow hosted use.
2. Record real responses into `adapters/<slug>/fixtures`.
3. Write the adapter and its tests against those fixtures. [adapters/sonaveeb](adapters/sonaveeb) is the reference.
4. Add a route in [apps/worker/src/app.ts](apps/worker/src/app.ts).

## Prove it works

Tests call the public seam: the MCP client for core and the Worker, `Dictionary.lookup` for adapters. They use recorded fixtures and an injected `fetch`, never the network. `pnpm test:contract` checks the live Ekilex API and needs `EKILEX_API_KEY`; it skips without one.

## Secrets

`EKILEX_API_KEY` is the only secret. Locally it lives in `apps/worker/.dev.vars`, which git ignores. In production it is a Worker secret. Never print it, log it, or write it into a file that git tracks.
