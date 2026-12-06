import type { Entry, Level } from "./entry";

export interface Dictionary {
  readonly slug: string;
  readonly name: string;
  readonly languageName: string;
  readonly matchesInflectedForms: boolean;
  lookup(query: string, level: Level): Promise<Entry[]>;
}

export class DictionaryUnavailable extends Error {
  constructor(
    readonly dictionary: string,
    readonly status: number,
  ) {
    super(`${dictionary} answered with HTTP ${status}.`);
    this.name = "DictionaryUnavailable";
  }
}
