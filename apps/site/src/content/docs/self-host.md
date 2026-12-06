---
title: Run it yourself
description: Run the Open Dictionaries MCP servers locally, test them with pnpm try, and add a new dictionary.
order: 6
nav: Run it yourself
---

The servers run as one Cloudflare Worker. The code is on [GitHub](https://github.com/krambertech/open-dictionaries-mcp) under the MIT license.

## Run locally

You need Node 24, pnpm and, for Sõnaveeb, a free Ekilex API key from [ekilex.ee](https://ekilex.ee).

```bash
pnpm install
echo "EKILEX_API_KEY=<your key>" > apps/worker/.dev.vars
pnpm dev
```

Then add `http://localhost:8787/sonaveeb/mcp` to your MCP client, or call the tool from a terminal:

```bash
pnpm try majas
```

Bokmålsordboka and Nynorskordboka read the open Ordbøkene API and need nothing more. The other dictionaries are served from a local D1 database that you build and load once, such as `pnpm jmdict:build` and then `pnpm jmdict:load` for JMdict. The scripts for each are in the [README](https://github.com/krambertech/open-dictionaries-mcp#readme). Then try a server by its URL:

```bash
pnpm try 食べる --url http://localhost:8787/jmdict/mcp
```

## How it is built

- `packages/core` defines the `Entry` format, the MCP server and its tools.
- `adapters/<dictionary>` maps one source to `Entry`.
- `apps/worker` routes requests, caches answers and limits lookups.
- `apps/site` is this website, built with Astro.

## Add a dictionary

Start with the license. A source can be served only when its terms allow a hosted, public service with credit. Then follow [the add-dictionary guide](https://github.com/krambertech/open-dictionaries-mcp/blob/main/.agents/skills/add-dictionary/SKILL.md), which lists every file a new dictionary touches.

[Suggest a dictionary](https://github.com/krambertech/open-dictionaries-mcp/issues/new?title=Dictionary%20suggestion%3A%20) on GitHub, or read [CONTRIBUTING.md](https://github.com/krambertech/open-dictionaries-mcp/blob/main/CONTRIBUTING.md) to build one.
