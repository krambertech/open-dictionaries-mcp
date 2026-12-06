# Open Dictionaries MCP

Open dictionaries as hosted MCP servers. Paste one URL into Claude, ChatGPT or any MCP client and ask about words: what they mean, which base word an inflected form belongs to, examples, synonyms and translations. No account and no API key.

| Dictionary | Language | Endpoint | Status |
|---|---|---|---|
| [Sõnaveeb](https://sonaveeb.ee) | Estonian | `https://dict.lymi.app/et/mcp` | Early access |
| [Bokmålsordboka](https://ordbokene.no) | Norwegian Bokmål | `https://dict.lymi.app/nb/mcp` | Early access |
| [Nynorskordboka](https://ordbokene.no) | Norwegian Nynorsk | `https://dict.lymi.app/nn/mcp` | Early access |

To add Sõnaveeb to Claude, open Settings, then Connectors, choose "Add custom connector" and paste `https://dict.lymi.app/et/mcp`. Other MCP clients take the same URL as a remote server over Streamable HTTP.

The server is in early access: it works, but caching and rate limits are still landing, so please do not share it widely yet.

## What it does

`lookup_word` takes any form of a word and returns every published sense: definitions, part of speech, CEFR level, examples, synonyms and translations. Ask in plain language:

> What does "majas" mean?

The answer names the base word ("majas" is the singular inessive of maja), lists the senses, and ends with a credit line linking back to the dictionary. Set `level` to `learner` for the simpler senses Sõnaveeb writes for learners.

## Run it locally

You need Node 24, pnpm and an Ekilex API key. [CONTRIBUTING.md](CONTRIBUTING.md) says how to get the key.

```bash
pnpm install
echo "EKILEX_API_KEY=<your key>" > apps/worker/.dev.vars
pnpm dev
```

Then add `http://localhost:8787/et/mcp` to your MCP client. The same server shows the website at `http://localhost:8787`, with setup steps for each client and the documentation.

The website's icons, share images and fonts are embedded in the Worker. After you change a source in `apps/worker/site-assets`, run `pnpm site:assets`. It needs `rsvg-convert` (from librsvg) and Google Chrome.

## Data and licenses

The code is MIT. The dictionary data is not: each source keeps its own license, and this project shows only what the source publishes, with credit. Sõnaveeb data is © Eesti Keele Instituut, CC BY 4.0. Bokmålsordboka and Nynorskordboka data is © Universitetet i Bergen and Språkrådet, CC BY 4.0. [docs/data-sources.md](docs/data-sources.md) has the details for each source.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) covers setup and pull requests. [docs/architecture.md](docs/architecture.md) explains how the pieces fit and what comes next.
