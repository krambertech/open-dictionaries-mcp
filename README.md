# Open Dictionaries MCP

Open dictionaries as hosted MCP servers. Paste one URL into Claude, ChatGPT or any MCP client and ask about words: what they mean, which base word an inflected form belongs to, examples, synonyms and translations. No account and no API key.

| Dictionary | Language | Endpoint | Status |
|---|---|---|---|
| [Sõnaveeb](https://sonaveeb.ee) | Estonian | `https://dict.lymi.app/sonaveeb/mcp` | Early access |
| [Bokmålsordboka](https://ordbokene.no) | Norwegian Bokmål | `https://dict.lymi.app/bokmalsordboka/mcp` | Early access |
| [Nynorskordboka](https://ordbokene.no) | Norwegian Nynorsk | `https://dict.lymi.app/nynorskordboka/mcp` | Early access |
| [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) | Japanese–English | `https://dict.lymi.app/jmdict/mcp` | Early access |
| [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) | Japanese kanji | `https://dict.lymi.app/jmdict/mcp`, tool `lookup_kanji` | Not live yet |
| [Wikisłownik](https://pl.wiktionary.org) | Polish | `https://dict.lymi.app/wikislownik/mcp` | Early access |
| [Lexin](https://lexin.nada.kth.se/lexin/) | Swedish | `https://dict.lymi.app/lexin/mcp` | Early access |
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | Chinese–English | `https://dict.lymi.app/cedict/mcp` | Not live yet |
| [Wiktionnaire](https://fr.wiktionary.org) | French | `https://dict.lymi.app/wiktionnaire/mcp` | Early access |
| [German Wiktionary](https://de.wiktionary.org) | German | `https://dict.lymi.app/wiktionary-de/mcp` | Early access |
| [Wikcionario](https://es.wiktionary.org) | Spanish | `https://dict.lymi.app/wikcionario/mcp` | Early access |

To add Sõnaveeb to Claude, open Settings, then Connectors, choose "Add custom connector" and paste `https://dict.lymi.app/sonaveeb/mcp`. Other MCP clients take the same URL as a remote server over Streamable HTTP.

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

Then add `http://localhost:8787/sonaveeb/mcp` to your MCP client. `pnpm dev` builds the website first and serves it at `http://localhost:8787`. To work on the website alone, `pnpm site` runs it with live reload at `http://localhost:4321`.

For Japanese, load JMdict and KANJIDIC2 into the local database once, and again after each EDRDG release you want. It downloads about 12 MB:

```bash
pnpm jmdict:build
pnpm jmdict:load
```

Then add `http://localhost:8787/jmdict/mcp`. Look words up in their dictionary form, such as 食べる; inflected forms such as 食べた are not matched yet. Ask about a single kanji, such as 日, and the client calls `lookup_kanji`; `pnpm try --kanji 日 --url http://localhost:8787/jmdict/mcp` shows its answer.

For Chinese, download `cedict_1_0_ts_utf-8_mdbg.txt.gz` from [MDBG's CC-CEDICT page](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) in a browser, because mdbg.net forbids scripted access. Then load it:

```bash
pnpm cedict:build --file ~/Downloads/cedict_1_0_ts_utf-8_mdbg.txt.gz
pnpm cedict:load
```

Then add `http://localhost:8787/cedict/mcp`. Look words up in simplified or traditional characters, or in pinyin with tone marks, tone numbers or no tones: 学习, 學習, xué xí, xue2xi2 and xuexi all find 学习.

For French, German or Spanish, build and load that edition of Wiktionary. Each downloads the Kaikki.org extraction of the whole edition: about 700 MB for French, 300 MB for German and 100 MB for Spanish:

```bash
pnpm wiktionary:build --edition fr
pnpm wiktionary:load --edition fr
```

Then add `http://localhost:8787/wiktionnaire/mcp`, `/wiktionary-de/mcp` or `/wikcionario/mcp`. Inflected forms find their headword: mangeons finds manger, ging finds gehen, comí finds comer.

## Data and licenses

The code is MIT. The dictionary data is not: each source keeps its own license, and this project shows only what the source publishes, with credit. Sõnaveeb data is © Eesti Keele Instituut, CC BY 4.0. Bokmålsordboka and Nynorskordboka data is © Universitetet i Bergen and Språkrådet, CC BY 4.0. JMdict data is the property of the Electronic Dictionary Research and Development Group and is used in conformance with the [Group's licence](https://www.edrdg.org/edrdg/licence.html), CC BY-SA 4.0; so is KANJIDIC2 data, and answers from `/jmdict/mcp` are under the same license. Wikisłownik data is by Wikisłownik contributors, CC BY-SA 4.0, and answers from `/wikislownik/mcp` stay under that license. Wiktionnaire, German Wiktionary and Wikcionario data is by each edition's contributors, CC BY-SA 4.0, and answers from `/wiktionnaire/mcp`, `/wiktionary-de/mcp` and `/wikcionario/mcp` stay under that license. Lexin data (Svenska ord) is published by Institutet för språk och folkminnen, CC BY 4.0. CC-CEDICT data is published by MDBG and continues CEDICT by Paul Andrew Denisowski, CC BY-SA 4.0; answers from `/cedict/mcp` stay under that license. [docs/data-sources.md](docs/data-sources.md) has the details for each source.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) covers setup and pull requests. [docs/architecture.md](docs/architecture.md) explains how the pieces fit and what comes next.
