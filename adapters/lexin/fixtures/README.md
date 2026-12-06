# Lexin fixtures

`swe_swe.xml` holds 34 unchanged `<Article>` elements from Lexin's Swedish dictionary, Svenska ord, 4th version (https://sprakresurser.isof.se/lexin/svenska/swe_swe.xml), in the file dated 2026-10-01, between the file's own opening and closing `<Dictionary>` lines.

Source: Lexin: Svenska ord, Institutet för språk och folkminnen (Isof), revised at Göteborgs universitet. License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), as stated on https://sprakresurser.isof.se/lexin/svenska/. These articles stay under that license.

The articles are the ones whose headword is in `HEADWORDS` in [`scripts/record-lexin-fixture.mjs`](../../../scripts/record-lexin-fixture.mjs). They cover a plain headword (hus), a verb and its past tense (springer, sprang), homonyms (fil, går, bra, absolut), a sub-sense (absolutism), a spelling variant and its cross-reference article (acne, akne), an abbreviation and its two cross-reference articles (AD), a compound listed in another entry (aktiebolag, bolag), a cross-reference article whose word no other article indexes (hr, herr), an index value with a compound bar (budkavel, budkavle), a repeated inflection label (karakteristisk), and audio, picture and theme elements that the adapter leaves out. `pnpm fixtures:record:lexin` records them again, from `--file <path>` or from Isof.
