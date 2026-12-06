# Open Dictionaries MCP

Open dictionaries as hosted MCP servers. Paste one URL into Claude, ChatGPT or any MCP client and ask about words: what they mean, which base word an inflected form belongs to, examples, synonyms and translations. No account and no API key.

| Dictionary | Language | Endpoint | Status |
|---|---|---|---|
| [Sõnaveeb](https://sonaveeb.ee) | Estonian | `https://dict.lymi.app/et/mcp` | Early access |
| [Bokmålsordboka](https://ordbokene.no) | Norwegian Bokmål | `https://dict.lymi.app/nb/mcp` | Early access |
| [Nynorskordboka](https://ordbokene.no) | Norwegian Nynorsk | `https://dict.lymi.app/nn/mcp` | Early access |
| [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) | Japanese–English | `https://dict.lymi.app/ja/mcp` | Early access |
| [Wikisłownik](https://pl.wiktionary.org) | Polish | `https://dict.lymi.app/pl/mcp` | Early access |
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | Chinese–English | `https://dict.lymi.app/zh/mcp` | Not live yet |

To add Sõnaveeb to Claude, open Settings, then Connectors, choose "Add custom connector" and paste `https://dict.lymi.app/et/mcp`. Other MCP clients take the same URL as a remote server over Streamable HTTP.

The server is in early access, so please don't share it widely yet.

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

Then add `http://localhost:8787/et/mcp` to your MCP client.

For Japanese, load JMdict into the local database once, and again after each EDRDG release you want. It downloads about 11 MB:

```bash
pnpm jmdict:build
pnpm jmdict:load
```

Then add `http://localhost:8787/ja/mcp`. Look words up in their dictionary form, such as 食べる; inflected forms such as 食べた are not matched yet.

For Chinese, load CC-CEDICT the same way. It downloads about 4 MB:

```bash
pnpm cedict:build
pnpm cedict:load
```

Then add `http://localhost:8787/zh/mcp`. Look words up in simplified or traditional characters, or in pinyin with tone marks, tone numbers or no tones: 学习, 學習, xué xí, xue2xi2 and xuexi all find 学习.

## Data and licenses

The code is MIT. The dictionary data is not: each source keeps its own license, and this project shows only what the source publishes, with credit. Sõnaveeb data is © Eesti Keele Instituut, CC BY 4.0. Bokmålsordboka and Nynorskordboka data is © Universitetet i Bergen and Språkrådet, CC BY 4.0. JMdict data is the property of the Electronic Dictionary Research and Development Group and is used in conformance with the [Group's licence](https://www.edrdg.org/edrdg/licence.html), CC BY-SA 4.0; answers from `/ja/mcp` are under the same license. Wikisłownik data is by Wikisłownik contributors, CC BY-SA 4.0, and answers from `/pl/mcp` stay under that license. CC-CEDICT data is published by MDBG and continues CEDICT by Paul Andrew Denisowski, CC BY-SA 4.0; answers from `/zh/mcp` stay under that license. [docs/data-sources.md](docs/data-sources.md) has the details for each source.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) covers setup and pull requests. [docs/architecture.md](docs/architecture.md) explains how the pieces fit and what comes next.
