export interface CedictLine {
  traditional: string;
  simplified: string;
  pinyin: string;
  definitions: string[];
}

const LINE = /^(\S+) (\S+) \[([^\]]*)\] \/(.*)\/\s*$/;
const RELEASE = /^#! date=(\d{4}-\d{2}-\d{2})T/;

export function parseLine(line: string): CedictLine | undefined {
  const match = LINE.exec(line);
  if (!match) return undefined;
  const [, traditional = "", simplified = "", pinyin = "", body = ""] = match;
  return {
    traditional,
    simplified,
    pinyin,
    definitions: body.split("/").filter((definition) => definition.trim().length > 0),
  };
}

export function parseRelease(lines: Iterable<string>): string | undefined {
  for (const line of lines) {
    if (!line.startsWith("#")) return undefined;
    const release = RELEASE.exec(line)?.[1];
    if (release !== undefined) return release;
  }
  return undefined;
}
