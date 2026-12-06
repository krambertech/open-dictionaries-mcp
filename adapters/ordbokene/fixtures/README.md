# Ordbøkene fixtures

Raw responses from the Ordbøkene API at https://ord.uib.no, recorded on 2026-12-06 for normalizer tests. `bm/` holds Bokmålsordboka and `nn/` holds Nynorskordboka.

Source: Bokmålsordboka / Nynorskordboka, Universitetet i Bergen og Språkrådet, ordbøkene.no. License: CC BY 4.0 (https://ordbokene.no/nob/about/open-data). The files are unchanged API responses.

`REQUESTS` in [`scripts/record-ordbokene-fixtures.mjs`](../../../scripts/record-ordbokene-fixtures.mjs) lists the request behind each file. `node scripts/record-ordbokene-fixtures.mjs` records them again. The API needs no key.
