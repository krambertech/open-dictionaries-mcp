import { type DictionaryEndpoint, mapTools } from "@open-dictionaries/core";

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

export function limitTools(
  endpoint: DictionaryEndpoint,
  limiter: LookupLimiter,
  clientAddress: string,
): DictionaryEndpoint {
  return mapTools(endpoint, (tool) => ({
    ...tool,
    async call(input) {
      const { success } = await limiter.limit({ key: clientAddress });
      if (!success) throw new TooManyLookups();
      return tool.call(input);
    },
  }));
}
