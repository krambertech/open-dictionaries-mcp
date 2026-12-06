---
title: Privacy and limits
description: What the Open Dictionaries servers and website record, how long answers are cached, and the lookup limit.
order: 5
nav: Privacy and limits
---

## What the servers record

The server writes no logs of its own. Cloudflare, which hosts it, keeps standard request logs: the path, such as `/sonaveeb/mcp`, the response status and the timing. The word your assistant looks up travels in the request body, which is not logged.

The server never sees your conversation, your account or your name. It receives only the word the assistant chose to look up.

## What the website records

This website sets no cookies and loads no analytics or tracking scripts.

## Caching

Answers are cached at the edge for up to 7 days, and "no entry" answers for 1 day. The retrieval date in each credit line shows how fresh an answer is.

## Limits

Each IP address can make 60 lookups a minute. Past that, the tool answers with an error asking the model to wait a minute. The servers are in early access, so limits may change.
