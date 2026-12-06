# Wikisłownik fixtures

`plwiktionary.jsonl` holds 14 unchanged lines of the Kaikki.org raw wiktextract file for the Polish Wiktionary (https://kaikki.org/plwiktionary/raw-wiktextract-data.jsonl.gz), extracted on 2026-11-02 from the plwiktionary dump of 2026-10-01.

Source: Wikisłownik (https://pl.wiktionary.org), by its contributors, through Kaikki.org and wiktextract. License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). These lines stay under that license.

The lines are the Polish records for kot, kota, być, czytać, stary, pies and trotuar, plus the Slovene record for kot so tests can check that other languages are left out. `POLISH_WORDS` in [`scripts/record-wikislownik-fixture.mjs`](../../../scripts/record-wikislownik-fixture.mjs) lists them. `pnpm fixtures:record:wikislownik` records them again, from `--file <path>` or from Kaikki.org.
