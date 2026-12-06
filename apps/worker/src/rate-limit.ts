import type { Dictionary, Entry, KanjiDictionary, Level } from "@open-dictionaries/core";

export const LOOKUPS_PER_MINUTE = 60;

export type LookupLimiter = Pick<RateLimit, "limit">;

export class TooManyLookups extends Error {
  constructor() {
    super(
      `Too many lookups from this address: the limit is ${LOOKUPS_PER_MINUTE} a minute. Try again in a minute.`,
    );
    this.name = "TooManyLookups";
  }
}

export function limitLookups(
  dictionary: Dictionary,
  limiter: LookupLimiter,
  clientAddress: string,
): Dictionary {
  const allow = async () => {
    const { success } = await limiter.limit({ key: clientAddress });
    if (!success) throw new TooManyLookups();
  };
  const source = dictionary.kanji;
  const kanji: KanjiDictionary | undefined = source && {
    name: source.name,
    lookup: async (characters) => {
      await allow();
      return source.lookup(characters);
    },
  };
  return {
    ...dictionary,
    ...(kanji ? { kanji } : {}),
    async lookup(query: string, level: Level): Promise<Entry[]> {
      await allow();
      return dictionary.lookup(query, level);
    },
  };
}
