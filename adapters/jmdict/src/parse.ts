import type { RawEntry, RawReading, RawSense, RawWriting } from "./schemas.ts";

export interface FileHeader {
  release: string | undefined;
  entities: Record<string, string>;
}

const XML_ESCAPES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};

export function decode(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|apos);/g, (escape) => XML_ESCAPES[escape] ?? escape);
}

function entityCode(text: string): string {
  const match = /^&([\w.-]+);$/.exec(text);
  return match?.[1] ?? decode(text);
}

export const ELEMENT = /^<(\w+)((?:\s+[\w:]+="[^"]*")*)\s*(?:\/>|>(.*)<\/\1>)$/;
export const ATTRIBUTE = /([\w:]+)="([^"]*)"/g;
const ENTITY = /^<!ENTITY\s+([\w.-]+)\s+"([^"]*)">$/;
const RELEASE = /^<!-- JMdict created: (\d{4}-\d{2}-\d{2}) -->$/;

export function* parseEntries(lines: Iterable<string>): Generator<RawEntry, void, undefined> {
  let entry: RawEntry | undefined;
  let writing: RawWriting | undefined;
  let reading: RawReading | undefined;
  let sense: RawSense | undefined;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === "<entry>") {
      entry = { seq: 0, writings: [], readings: [], senses: [] };
      continue;
    }
    if (entry === undefined) continue;
    if (line === "</entry>") {
      yield entry;
      entry = undefined;
      continue;
    }
    if (line === "<k_ele>") {
      writing = { text: "", info: [], priority: [] };
      entry.writings.push(writing);
      continue;
    }
    if (line === "<r_ele>") {
      reading = { text: "", noKanji: false, restrictedTo: [], info: [], priority: [] };
      entry.readings.push(reading);
      continue;
    }
    if (line === "<sense>") {
      sense = {
        kanjiOnly: [],
        readingOnly: [],
        pos: [],
        field: [],
        misc: [],
        dialect: [],
        info: [],
        glosses: [],
      };
      entry.senses.push(sense);
      continue;
    }
    const match = ELEMENT.exec(line);
    if (match === null) continue;
    const [, name, attributes = "", body = ""] = match;
    const value = decode(body);
    switch (name) {
      case "ent_seq":
        entry.seq = Number(value);
        break;
      case "keb":
        if (writing) writing.text = value;
        break;
      case "ke_inf":
        writing?.info.push(entityCode(body));
        break;
      case "ke_pri":
        writing?.priority.push(value);
        break;
      case "reb":
        if (reading) reading.text = value;
        break;
      case "re_nokanji":
        if (reading) reading.noKanji = true;
        break;
      case "re_restr":
        reading?.restrictedTo.push(value);
        break;
      case "re_inf":
        reading?.info.push(entityCode(body));
        break;
      case "re_pri":
        reading?.priority.push(value);
        break;
      case "stagk":
        sense?.kanjiOnly.push(value);
        break;
      case "stagr":
        sense?.readingOnly.push(value);
        break;
      case "pos":
        sense?.pos.push(entityCode(body));
        break;
      case "field":
        sense?.field.push(entityCode(body));
        break;
      case "misc":
        sense?.misc.push(entityCode(body));
        break;
      case "dial":
        sense?.dialect.push(entityCode(body));
        break;
      case "s_inf":
        sense?.info.push(value);
        break;
      case "gloss": {
        const type = [...attributes.matchAll(ATTRIBUTE)].find(([, key]) => key === "g_type")?.[2];
        sense?.glosses.push(type === undefined ? { text: value } : { text: value, type });
        break;
      }
    }
  }
}

export function parseHeader(lines: Iterable<string>): FileHeader {
  const entities: Record<string, string> = {};
  let release: string | undefined;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const entity = ENTITY.exec(line);
    if (entity?.[1] !== undefined && entity[2] !== undefined) entities[entity[1]] = entity[2];
    const created = RELEASE.exec(line);
    if (created?.[1] !== undefined) release = created[1];
    if (line === "<entry>") break;
  }
  return { release, entities };
}
