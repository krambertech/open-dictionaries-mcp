---
title: Data and licenses
description: Where each Open Dictionaries server gets its data, the license it is served under, the credit every answer carries and what the project changes.
order: 4
nav: Data and licenses
---

The code of Open Dictionaries is MIT. The dictionaries are not: each keeps its publisher's license, and every page and every answer carries its credit. A source is added only when its license allows a hosted, public service.

## Show only what the source publishes

Sõnaveeb's API holds more than sonaveeb.ee shows, such as unpublished senses and examples. The server checks each one and keeps only what the website publishes. If a sense is public but one of its examples is not, the answer has the sense without that example. The other sources publish everything they share.

## Sõnaveeb

- **Publisher:** Eesti Keele Instituut (EKI)
- **Datasets:** EKI ühendsõnastik 2026 for senses and related words, EKI eesti keele morfoloogiline andmebaas for word forms, and Eesti keele naabersõnade sõnastik 2019 for collocations, all read through the Ekilex API
- **License:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit on each answer:** Source: the dataset the answer comes from, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0, with a link to the word and the retrieval date.
- **Changes:** keeps only what Sõnaveeb publishes, checked item by item; splits a word into four answers: senses, word forms, collocations and related words; leaves out etymology, secondary collocations, images and audio; at the learner level, shows only the synonyms marked public and keeps Ekilex's sense numbers; reformats entries as text and JSON; adds English names for parts of speech and cases.

## JMdict

- **Publisher:** Electronic Dictionary Research and Development Group (EDRDG)
- **Dataset:** JMdict_e, the Japanese–English part of JMdict, refreshed weekly
- **License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), under the [EDRDG licence](https://www.edrdg.org/edrdg/licence.html)
- **Credit on each answer:** the source line, EDRDG's acknowledgement with links to its licence and the [JMdict project](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project), the CC BY-SA 4.0 link and the list of changes.
- **Changes:** leaves out search-only spellings from answers; turns entity codes into readable labels; leaves out cross-references, antonyms and loanword sources for now; reformats entries as text and JSON.
- **Share-alike:** answers are adapted material under CC BY-SA 4.0. If you reuse them, keep that license.

## KANJIDIC2

Served by the JMdict server as the `lookup_kanji` tool. Not live yet.

- **Publisher:** Electronic Dictionary Research and Development Group (EDRDG)
- **Dataset:** KANJIDIC2, loaded with JMdict and refreshed with it
- **License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), under the [EDRDG licence](https://www.edrdg.org/edrdg/licence.html)
- **Credit on each kanji:** the source line, EDRDG's acknowledgement with links to its licence and the [KANJIDIC project](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project), the CC BY-SA 4.0 link and the list of changes.
- **Changes:** keeps Japanese readings, English meanings, stroke count, grade, JLPT level and frequency only.

JMdict and KANJIDIC2 are the property of the Electronic Dictionary Research and Development Group and are used in conformance with the Group's licence.

## Bokmålsordboka and Nynorskordboka

- **Publisher:** Universitetet i Bergen og Språkrådet, at [ordbøkene.no](https://ordbokene.no)
- **Dataset:** Bokmålsordboka and Nynorskordboka, read through the open Ordbøkene API
- **License:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit on each answer:** Source: Bokmålsordboka (or Nynorskordboka), Universitetet i Bergen og Språkrådet, via ordbøkene.no. CC BY 4.0, with a link to the article and the retrieval date.
- **Changes:** numbers sub-senses as 1.1; expands the dictionary's abbreviations; leaves out fixed expressions, etymology, pronunciation and inflection tables; adds English names for parts of speech and forms; reformats entries as text and JSON.

## Wikisłownik

- **Publisher:** Wikisłownik contributors, hosted by the Wikimedia Foundation
- **Dataset:** the Polish entries of Wikisłownik, through the Kaikki.org extraction, refreshed monthly
- **License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **Credit on each answer:** Source: Wikisłownik dump of the date, Wikisłownik contributors, via Kaikki.org and wiktextract. CC BY-SA 4.0, with a link to the word and to its page history for authors.
- **Changes:** keeps only the Polish section of each page; leaves out pronunciation, etymology, images and inflection tables; keeps translations into eight languages; reformats entries as text and JSON.
- **Share-alike:** answers are adapted material under CC BY-SA 4.0. If you reuse them, keep that license.

## Wiktionnaire, German Wiktionary and Wikcionario

- **Publisher:** each edition's contributors, hosted by the Wikimedia Foundation
- **Dataset:** the French, German and Spanish entries of each edition, through the Kaikki.org extraction, refreshed monthly
- **License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **Credit on each answer:** Source: the edition's dump of the date, its contributors, via Kaikki.org and wiktextract. CC BY-SA 4.0, with a link to the word and to its page history for authors.
- **Changes:** keeps only words in the edition's own language; finds a headword from its conjugated or declined forms; leaves out pronunciation, etymology, idioms, images and inflection tables; keeps translations into eight languages; reformats entries as text and JSON.
- **Share-alike:** answers are adapted material under CC BY-SA 4.0. If you reuse them, keep that license.

## Lexin

- **Publisher:** Institutet för språk och folkminnen (Isof)
- **Dataset:** Lexin: Svenska ord, 4th version, revised at Göteborgs universitet for Isof, refreshed monthly
- **License:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit on each answer:** Source: Lexin: Svenska ord, 4th version, Institutet för språk och folkminnen (Isof), via Lexin. CC BY 4.0, with a link to the word and the file date.
- **Changes:** moves pronunciation, forms, compounds and expressions into notes; numbers sub-senses as 1.1; leaves out audio, pictures and themes; reformats entries as text and JSON.

## CC-CEDICT

Coming soon.

- **Publisher:** [MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) and the CC-CEDICT editors
- **Dataset:** CC-CEDICT, Chinese–English, refreshed by hand
- **License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **Credit on each answer:** Source: CC-CEDICT, MDBG and the CC-CEDICT editors, with a link to the word on mdbg.net, the release date and the list of changes.
- **Changes:** shows pinyin with tone marks; makes each definition a numbered sense; moves classifiers into notes; shows Taiwan pronunciations as readings; reformats entries as text and JSON.
- **Share-alike:** answers are adapted material under CC BY-SA 4.0. If you reuse them, keep that license.

CC-CEDICT continues CEDICT by Paul Andrew Denisowski and is published by MDBG.

## Not affiliated

Open Dictionaries is independent. It is not affiliated with or endorsed by any dictionary's publisher, and it does not use their logos. The full record of each source is in [docs/data-sources.md](https://github.com/krambertech/open-dictionaries-mcp/blob/main/docs/data-sources.md) on GitHub.
