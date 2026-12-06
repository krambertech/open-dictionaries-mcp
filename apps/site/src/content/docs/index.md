---
title: How Open Dictionaries works
description: What the Open Dictionaries MCP servers are, how a lookup travels from your assistant to the dictionary, and what comes back.
order: 1
nav: Overview
---

Open Dictionaries runs one MCP server for each dictionary. MCP, the Model Context Protocol, is the standard way for AI assistants such as Claude and ChatGPT to call outside tools. You add a dictionary's URL to your assistant once. After that, when you ask about a word, the assistant looks it up in the dictionary and answers from the entry.

## What happens when you ask

1. You ask your assistant something like "what does *majas* mean?"
2. The assistant decides a lookup would help and calls the dictionary's `lookup_word` tool with the word.
3. The server finds the entry in the source dictionary. Inflected forms work: *majas* finds *maja*.
4. The server keeps only what the dictionary publishes on its own website and returns it as text, plus the same data as structured JSON.
5. The assistant writes its reply from that entry. Every tool result ends with the dictionary's credit line and a link to the word on the dictionary's own site. The assistant decides whether to show it.

## What you need

- An assistant that supports remote MCP servers. Claude, ChatGPT, VS Code, Grok and Claude Code all do. In ChatGPT, custom connectors need a Pro, Business, Enterprise or Edu plan. [Connect an assistant](/docs/connect) has the steps for each.
- Nothing else. There is no account, no sign-in and no API key.

## The servers

Each dictionary has its own URL, so you add only the languages you study.

| Dictionary | Language | Server URL |
|---|---|---|
| [Sõnaveeb](/sonaveeb) | Estonian | `https://dict.lymi.app/sonaveeb/mcp` |
| [Wiktionnaire](/wiktionnaire) | French | `https://dict.lymi.app/wiktionnaire/mcp` |
| [German Wiktionary](/wiktionary-de) | German | `https://dict.lymi.app/wiktionary-de/mcp` |
| [JMdict](/jmdict) | Japanese | `https://dict.lymi.app/jmdict/mcp` |
| [Bokmålsordboka](/bokmalsordboka) | Norwegian Bokmål | `https://dict.lymi.app/bokmalsordboka/mcp` |
| [Nynorskordboka](/nynorskordboka) | Norwegian Nynorsk | `https://dict.lymi.app/nynorskordboka/mcp` |
| [Wikisłownik](/wikislownik) | Polish | `https://dict.lymi.app/wikislownik/mcp` |
| [Wikcionario](/wikcionario) | Spanish | `https://dict.lymi.app/wikcionario/mcp` |
| [Lexin](/lexin) | Swedish | `https://dict.lymi.app/lexin/mcp` |
| [CC-CEDICT](/cedict) | Chinese | Coming soon |

All servers use the Streamable HTTP transport, need no authentication and are read-only.

## Who runs it

[Lymi](https://lymi.app), a flashcard app for language learners, made and hosts Open Dictionaries. The code is open source under the MIT license, on [GitHub](https://github.com/krambertech/open-dictionaries-mcp). The dictionary data belongs to each dictionary's publisher and keeps its own license. [Data and licenses](/docs/data) has the details.
