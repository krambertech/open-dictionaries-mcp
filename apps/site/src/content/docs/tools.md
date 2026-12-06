---
title: Tool reference
description: The tools of the Open Dictionaries MCP servers, from lookup_word on every server to Sõnaveeb's word forms, collocations and related words, with their inputs and what they return.
order: 3
nav: Tools
---

Every dictionary server has `lookup_word`, so an assistant that knows one server knows how to ask any of them. A server adds tools for what its source publishes beyond senses: Sõnaveeb has word forms, collocations and related words, and JMdict will have kanji. All tools are read-only: they carry `readOnlyHint: true` and `openWorldHint: true`.

## What every tool returns

Each result has two parts:

- `content`: Markdown text, ending with the credit line. This is what the model reads, and all a text-only client needs.
- `structuredContent`: the same answer as JSON, in the shape the tool's output schema declares.

When the dictionary has no entry, the text says so, for example `Sõnaveeb has no Estonian entry for "majjaa".`, and the list of words is empty.

## lookup_word

On every server. Finds up to 10 entries for a word, or 5 on Sõnaveeb. JMdict and CC-CEDICT need the dictionary form; the others also find a word from an inflected form.

| Input | Type | Notes |
|---|---|---|
| `query` | string, 1 to 100 characters | Any form of the word. Leading and trailing spaces are removed and the text is normalised to Unicode NFC. Case is kept, because a capitalised word can be a different headword. |
| `level` | `"full"` or `"learner"` | Optional, `"full"` by default. `"learner"` returns the simpler senses and examples a dictionary writes for learners, where it has them. Sõnaveeb does; the others return the same senses as the full level. |

A real answer from Sõnaveeb, shortened:

```text
## maja

"majas" is singular inessive (ainsuse seesütlev) of maja.

1. hoone inimestele elamiseks, töötamiseks, nende teenindamiseks vms
   Labels: noun, A1
   Examples: Kodumaja. | Palkmaja. | Maja taga on kuur ja garaaž. | Elame ühes majas.
   Synonyms: hoone, ehitis, ehitus (harv), tare, koda (vananenud), elamu, …
   Translations (en): house, building
   Translations (uk): будинок, дім, хата
   Collocations: 58, listed by get_collocations

…

Related words: 257, listed by get_related_words

Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0. https://sonaveeb.ee/search/unif/dlall/dsall/maja (retrieved 2026-12-06)
```

## Sõnaveeb's other tools

Each takes `query`, any form of the word, and answers from what Sõnaveeb shows for it.

### get_word_forms

Every form of the word: the 14 cases in singular and plural, or a verb's conjugation. Each form has its English and Estonian label, and the answer gives the inflection type and the stress marks EKI publishes. The credit names EKI's morphological database.

```text
## maja

Inflection type 17u

Main forms: maja, majad, majade, maju, majasid

| | singular | plural |
|---|---|---|
| nominative | maja | majad |
| genitive | maja | majade |
| partitive | maja | maju ~ majasid |
| short illative | majja [m`ajja] | – |
…
```

### get_collocations

The words it goes with in each sense, grouped by the neighbouring word's part of speech, with example sentences. The credit names Eesti keele naabersõnade sõnastik 2019.

```text
1. hoone inimestele elamiseks, töötamiseks, nende teenindamiseks vms
   with an adjective (omadussõnaga): uus maja, vana maja, suur maja, väike maja, …
   with a verb (tegusõnaga): maja ehitama, maja ostma, maja müüma, …
   Examples: Maja asub mere ääres. | Maja valmis väga kiiresti.
```

### get_related_words

Set expressions, compounds that start or end with the word, derived words, similar words and possible equivalents in other languages. It takes `level` like `lookup_word`: at `"learner"` it returns the shorter lists Sõnaveeb shows learners.

```text
Set expressions: maja pidama, kord on majas, rahu majas, Valge Maja, …
Compounds ending in this word: aiamaja, elumaja, kaubamaja, koolimaja, …
Compounds starting with this word: majaelanik, majaperemees, majarahu, …
```

## lookup_kanji

Only on the JMdict server, and not live yet. Describes each kanji in `characters`, such as 日 or 食堂, from KANJIDIC2: on and kun readings, English meanings, stroke count, school grade, JLPT level and frequency. Each kanji ends with the KANJIDIC2 credit. For what a word means, the assistant uses `lookup_word`.

## The Entry format

Sõnaveeb's answers follow Sõnaveeb's own structure. The other dictionaries share one shape, `Entry`, for `lookup_word`:

| Field | Holds |
|---|---|
| `id` | A stable id, such as `jmdict:1358280`. |
| `headword`, `homonym` | The word and its homonym number. Homonyms are separate entries. |
| `language` | The ISO 639-1 code, such as `ja`. |
| `writings`, `readings` | Every spelling and reading, with labels and a `common` flag. JMdict fills these with kanji forms and kana readings, CC-CEDICT with simplified and traditional forms and pinyin. |
| `matchedForm` | Set when the query was an inflected form: `{ "form": "huset", "label": "definite singular" }`. |
| `senses` | Numbered senses, each with `definitions`, `partOfSpeech`, `register`, `domains`, an optional CEFR `proficiency`, `notes`, `examples`, `synonyms` and `translations`. |
| `source` | The credit: dictionary, publisher, dataset, license, a link to the word on the source's own site and the retrieval date. Some sources add a `notice` their license requires word for word. |

## Limits

Each IP address can make 60 lookups a minute, counted across all dictionaries. Past that, the tool answers with an error that asks the model to wait a minute. Answers are cached for up to 7 days.
