const TONE_MARKS: Record<string, string> = {
  "1": "̄",
  "2": "́",
  "3": "̌",
  "4": "̀",
};
const BREVE = "\u0306";
const TONE_OF_MARK = new Map([
  ...Object.entries(TONE_MARKS).map(([tone, mark]): [string, string] => [mark, tone]),
  [BREVE, "3"],
]);
const DIAERESIS = "̈";
const VOWELS = /[aeiouü]/i;
const SEPARATORS = /[\s'’\-·,.]/;

function markedIndex(letters: string): number {
  const lower = letters.toLowerCase();
  for (const vowel of ["a", "e"]) {
    if (lower.includes(vowel)) return lower.indexOf(vowel);
  }
  if (lower.includes("ou")) return lower.indexOf("ou");
  for (let index = lower.length - 1; index >= 0; index--) {
    if (VOWELS.test(lower[index] ?? "")) return index;
  }
  return 0;
}

function syllableWithMark(letters: string, tone: string): string {
  const plain = letters.replaceAll("u:", "ü").replaceAll("U:", "Ü");
  const mark = TONE_MARKS[tone];
  if (mark === undefined) return plain;
  const at = markedIndex(plain) + 1;
  return `${plain.slice(0, at)}${mark}${plain.slice(at)}`.normalize("NFC");
}

function tokenWithMarks(token: string): string {
  return token.replaceAll(/([a-zü:]+)([1-5])/gi, (_match, letters: string, tone: string) =>
    syllableWithMark(letters, tone),
  );
}

export function withToneMarks(numbered: string): string {
  const syllables = numbered.split(" ");
  const words: string[] = [];
  for (const syllable of syllables) {
    const marked = tokenWithMarks(syllable);
    if (/^r5$/i.test(syllable) && words.length > 0) {
      words.push(`${words.pop() ?? ""}${marked.slice(0, 1)}`);
    } else {
      words.push(marked);
    }
  }
  return words.join(" ");
}

export interface PinyinKeys {
  toned: string | undefined;
  toneless: string;
}

export function pinyinKeys(text: string): PinyinKeys | undefined {
  let letters = "";
  let tones = "";
  let toned = false;
  for (const char of text.normalize("NFD").toLowerCase()) {
    if (char >= "a" && char <= "z") {
      letters += char;
    } else if ((char === DIAERESIS || char === ":") && letters.endsWith("u")) {
      letters = `${letters.slice(0, -1)}v`;
    } else if (TONE_OF_MARK.has(char)) {
      tones += TONE_OF_MARK.get(char) ?? "";
      toned = true;
    } else if (char >= "1" && char <= "4") {
      tones += char;
      toned = true;
    } else if (char === "5") {
      toned = true;
    } else if (char === "̂" || char === ":" || SEPARATORS.test(char)) {
      continue;
    } else {
      return undefined;
    }
  }
  if (letters.length === 0) return undefined;
  return {
    toned: toned ? `py:${letters}:${tones}` : undefined,
    toneless: `py:${letters}`,
  };
}
