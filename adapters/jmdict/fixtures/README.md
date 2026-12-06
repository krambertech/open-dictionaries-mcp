# JMdict fixtures

`JMdict_e.xml` is an excerpt of JMdict_e, the Japanese–English JMdict file, release of 2026-12-05. It keeps the file's header and DTD and 22 whole entries, each unchanged.

Source: JMdict, Electronic Dictionary Research and Development Group (https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project). License: CC BY-SA 4.0, under the Group's licence (https://www.edrdg.org/edrdg/licence.html). This excerpt is shared under the same license.

`kanjidic2.xml` is an excerpt of KANJIDIC2, release of 2026-12-06. It keeps the file's header and DTD and four whole characters. The one change: each SKIP code (`q_code qc_type="skip"`) is removed, because Jack Halpern publishes SKIP codes under a non-commercial licence of their own. Source: KANJIDIC2, Electronic Dictionary Research and Development Group (https://www.edrdg.org/wiki/index.php/KANJIDIC_Project). License: CC BY-SA 4.0, under the Group's licence, which names the holders of the other codes and readings in section 8. This excerpt is shared under the same license.

`ENTRIES` and `KANJI` in [`scripts/record-jmdict-fixture.mjs`](../../../scripts/record-jmdict-fixture.mjs) list each entry and kanji and why it is here. `pnpm fixtures:record:jmdict` records both files again from the latest release.
