import { DictionaryUnavailable } from "@open-dictionaries/core";

export type Query = (sql: string, params: readonly string[]) => Promise<unknown[]>;

export async function ask(
  source: string,
  query: Query,
  sql: string,
  params: readonly string[],
): Promise<unknown[]> {
  try {
    return await query(sql, params);
  } catch {
    throw new DictionaryUnavailable(source, 503);
  }
}
