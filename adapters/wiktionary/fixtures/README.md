# Wiktionary fixtures

Each file holds unchanged lines of the Kaikki.org raw wiktextract file for one Wiktionary edition:

| File | Edition | Source file | Dump |
|---|---|---|---|
| `frwiktionary.jsonl` | Wiktionnaire (https://fr.wiktionary.org) | https://kaikki.org/frwiktionary/raw-wiktextract-data.jsonl.gz | frwiktionary dump of 2026-10-01, extracted 2026-11-02 |
| `dewiktionary.jsonl` | German Wiktionary (https://de.wiktionary.org) | https://kaikki.org/dewiktionary/raw-wiktextract-data.jsonl.gz | dewiktionary dump of 2026-11-01, extracted 2026-11-01 |
| `eswiktionary.jsonl` | Wikcionario (https://es.wiktionary.org) | https://kaikki.org/eswiktionary/raw-wiktextract-data.jsonl.gz | eswiktionary dump of 2026-11-01, extracted 2026-11-02 |

Source: the contributors of each edition, through Kaikki.org and wiktextract. License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). These lines stay under that license.

`FIXTURE_WORDS` in [`scripts/record-wiktionary-fixtures.mjs`](../../../scripts/record-wiktionary-fixtures.mjs) lists the words in each file: headwords with several sections or with sub-senses, the form-of pages that point at them, and one record in another language from the same edition, so tests can check that it is left out. `pnpm fixtures:record:wiktionary --edition <fr|de|es>` records a file again, from `--file <path>` or from Kaikki.org.
