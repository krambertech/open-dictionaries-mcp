---
title: Privacy and limits
description: What the Open Dictionaries servers and website record, how long answers are cached, and the lookup limit.
order: 5
nav: Privacy and limits
---

## What the servers record

Each lookup carries the word your assistant chose to look up and the IP address of the client that sent it. For Claude and ChatGPT, that is their servers' address. For Claude Code, VS Code and other apps on your computer, it is yours. The server uses the address only to count lookups against the limit below. It never sees your conversation, your account or your name.

The server writes no logs of its own. Cloudflare, which hosts it, keeps request logs: the path, such as `/sonaveeb/mcp`, the time, the response status and request details such as the IP address. The word travels in the request body, which is not logged.

Sõnaveeb lookups send the word to EKI's Ekilex API, and Bokmålsordboka and Nynorskordboka lookups send it to ord.uib.no. The other dictionaries answer from databases inside Cloudflare.

## What the website records

This website sets no cookies and loads no analytics or tracking scripts.

## Caching

Answers are cached at the edge for up to 7 days, and "no entry" answers for 1 day. The cache keys an answer by the word, with nothing about who asked. The retrieval date in each credit line shows how fresh an answer is.

## Limits

Each IP address can make 60 lookups a minute, counted across all dictionaries. Past that, the tool answers with an error asking the model to wait a minute. The servers are in early access, so limits may change.
