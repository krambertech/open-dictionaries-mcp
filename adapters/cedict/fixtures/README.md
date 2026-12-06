# CC-CEDICT fixtures

`cedict_ts.u8` is an excerpt of CC-CEDICT, release of 2026-12-06. It keeps the file's header and every line for 21 words, each line unchanged.

Source: CC-CEDICT, published by MDBG (https://www.mdbg.net/chinese/dictionary?page=cc-cedict), a continuation of CEDICT by Paul Andrew Denisowski. License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). This excerpt is shared under the same license.

`WORDS` in [`scripts/record-cedict-fixture.mjs`](../../../scripts/record-cedict-fixture.mjs) lists each word and why it is here. `pnpm fixtures:record:cedict` records them again from the latest release; `--file <path>` reads a release already downloaded.
