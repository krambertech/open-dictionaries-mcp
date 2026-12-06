# Contributing

## Set up

1. Install Node 24 and enable pnpm with `corepack enable`.
2. Run `pnpm install`.
3. Run `pnpm verify`. It must pass before you change anything.

Most work needs no API key: tests run against recorded responses in `adapters/sonaveeb/fixtures` and excerpts of JMdict and CC-CEDICT in `adapters/jmdict/fixtures` and `adapters/cedict/fixtures`. `pnpm fixtures:record:jmdict` and `pnpm fixtures:record:cedict` record them again from the latest release.

## Get an Ekilex API key

You need a key to run the server locally, to run `pnpm test:contract`, or to record new fixtures with `pnpm fixtures:record`.

1. Create an account at [ekilex.ee](https://ekilex.ee).
2. Generate an API key on your profile page.
3. Copy the key into `apps/worker/.dev.vars` as `EKILEX_API_KEY=<key>`. Git ignores that file.

Keep the key out of commits, issues and logs.

## Make a change

1. Read [AGENTS.md](AGENTS.md) and [CODING_STANDARDS.md](CODING_STANDARDS.md). They apply to people and coding agents alike.
2. Write a test that shows the behaviour, then the code.
3. Run `pnpm verify`. `pnpm fix` formats and fixes what it can.
4. To see what a client sees, start the Worker with `pnpm dev` and run `pnpm try maja`. For Japanese, run `pnpm jmdict:build` and `pnpm jmdict:load` once, then `pnpm try 食べる --url http://localhost:8787/jmdict/mcp`. For Chinese, run `pnpm cedict:build` and `pnpm cedict:load`, then `pnpm try 学习 --url http://localhost:8787/cedict/mcp`.

## Open a pull request

The title is a conventional commit: `type(scope): lower-case summary`, with no trailing period. The scope is a package or a dictionary, such as `core`, `sonaveeb` or `worker`. Fill in [the template](.github/pull_request_template.md). `pnpm pr:check <body file> "<title>"` checks the title and description the same way CI does.

A pull request that adds a dictionary also adds its row to [docs/data-sources.md](docs/data-sources.md), with a link to the license that allows hosted use.
