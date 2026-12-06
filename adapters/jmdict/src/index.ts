import { type Dictionary, DictionaryUnavailable, type Entry } from "@open-dictionaries/core";
import { z } from "zod";
import { createKanjidic } from "./kanji.ts";
import { frequencyRank, headwordOf, toEntry } from "./normalize.ts";
import { ask, type Query } from "./query.ts";
import { Entities, EntryRow, MetaRow, RawEntry } from "./schemas.ts";

export { buildSql } from "./build.ts";
export type { Query } from "./query.ts";

export interface JmdictOptions {
  query: Query;
}

const NAME = "JMdict";
const MAX_ENTRIES = 10;

function rank(left: RawEntry, right: RawEntry): number {
  const [leftCommon, leftBand] = frequencyRank(left);
  const [rightCommon, rightBand] = frequencyRank(right);
  return leftCommon - rightCommon || leftBand - rightBand || left.seq - right.seq;
}

export function createJmdict({ query }: JmdictOptions): Dictionary {
  return {
    slug: "jmdict",
    name: NAME,
    languageName: "Japanese",
    matchesInflectedForms: false,
    kanji: createKanjidic(query),
    async lookup(text) {
      const [rows, metaRows] = await Promise.all([
        ask(
          NAME,
          query,
          "SELECT DISTINCT entry.body AS body FROM form JOIN entry ON entry.seq = form.seq WHERE form.text = ?",
          [text],
        ),
        ask(NAME, query, "SELECT key, value FROM meta WHERE key IN ('release', 'entities')", []),
      ]);
      const meta = new Map(
        z
          .array(MetaRow)
          .parse(metaRows)
          .map((row) => [row.key, row.value]),
      );
      const release = meta.get("release");
      const entitiesJson = meta.get("entities");
      if (release === undefined || entitiesJson === undefined) {
        throw new DictionaryUnavailable(NAME, 503);
      }
      const entities = Entities.parse(JSON.parse(entitiesJson));

      const homonyms = new Map<string, number>();
      return z
        .array(EntryRow)
        .parse(rows)
        .map((row) => RawEntry.parse(JSON.parse(row.body)))
        .toSorted(rank)
        .slice(0, MAX_ENTRIES)
        .map((entry): Entry => {
          const headword = headwordOf(entry);
          const homonym = (homonyms.get(headword) ?? 0) + 1;
          homonyms.set(headword, homonym);
          return toEntry(entry, entities, release, homonym);
        });
    },
  };
}
