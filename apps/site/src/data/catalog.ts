import type { Server } from "./clients";

export const SITE_ORIGIN = "https://dict.lymi.app";
export const SITE_NAME = "Open Dictionaries";
export const REPOSITORY_URL = "https://github.com/krambertech/open-dictionaries-mcp";
export const SUGGEST_URL = `${REPOSITORY_URL}/issues/new?title=Dictionary%20suggestion%3A%20`;
export const LYMI = { name: "Lymi", url: "https://lymi.app" };
export const LOOKUPS_PER_MINUTE = 60;

export type Status = "live" | "soon";

export interface Flashcard {
  term: string;
  reading?: string;
  meaning: string;
}

export interface Tool {
  name: string;
  does: string;
  input: string[];
  available: boolean;
}

export interface Question {
  question: string;
  answer: string;
}

export interface License {
  name: string;
  url: string;
}

export interface Dictionary {
  slug: string;
  lang: string;
  glyph: string;
  name: string;
  status: Status;
  language: { english: string; native: string };
  publisher: { name: string; url: string };
  dataset: string;
  access: string;
  sourceUrl: string;
  license: License;
  notice?: string;
  summary: string;
  nativeLine: string;
  searchTitle: string;
  searchDescription: string;
  keywords: string[];
  prompts: string[];
  flashcard: Flashcard;
  tools: Tool[];
  questions: Question[];
  credits: string;
}

const CC_BY: License = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" };
const CC_BY_SA: License = {
  name: "CC BY-SA 4.0",
  url: "https://creativecommons.org/licenses/by-sa/4.0/",
};

const LOOKUP_TOOL: Tool = {
  name: "lookup_word",
  does: "Finds every published sense of a word, with examples and translations.",
  input: ["query", 'level: "learner"'],
  available: true,
};

export const SONAVEEB: Dictionary = {
  slug: "sonaveeb",
  credits: "sõnaveeb",
  lang: "et",
  glyph: "õ",
  name: "Sõnaveeb",
  status: "live",
  language: { english: "Estonian", native: "eesti keel" },
  publisher: { name: "Eesti Keele Instituut", url: "https://eki.ee" },
  dataset: "EKI ühendsõnastik 2026",
  access: "Ekilex API",
  sourceUrl: "https://sonaveeb.ee",
  license: CC_BY,
  summary:
    "Sõnaveeb is the Estonian dictionary of the Institute of the Estonian Language. With this MCP server, your assistant reads what Sõnaveeb shows for a word: its senses with examples, synonyms and translations, all its forms, the words it goes with, and its compounds and set expressions. Any form of the word finds it.",
  nativeLine: "Eesti keele sõnaraamat sinu AI-assistendis.",
  searchTitle: "Sõnaveeb MCP server: the Estonian dictionary in Claude and ChatGPT",
  searchDescription:
    "Add Sõnaveeb, the Estonian dictionary of the Institute of the Estonian Language, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Meanings, word forms, collocations and translations from any form of a word. Free, no account.",
  keywords: [
    "Sõnaveeb MCP",
    "Estonian dictionary MCP server",
    "eesti keele sõnaraamat",
    "Estonian word forms",
    "Ekilex API",
    "Estonian dictionary Claude",
  ],
  prompts: [
    "What does “majas” mean?",
    "Show me all the forms of “maja”.",
    "Which words go with “maja”?",
    "Explain “minema” to me at learner level.",
  ],
  flashcard: { term: "maja", meaning: "house, building" },
  tools: [
    {
      ...LOOKUP_TOOL,
      does: "Finds every published sense of a word, with examples, synonyms and translations. At the learner level, gives the simpler senses written for learners, with CEFR levels.",
      input: ["query", 'level: "learner"'],
    },
    {
      name: "get_word_forms",
      does: "Every form of the word: the 14 cases in singular and plural, or a verb's conjugation, with English and Estonian labels.",
      input: ["query"],
      available: true,
    },
    {
      name: "get_collocations",
      does: "The words it goes with in each sense, such as uus maja or maja ehitama, with examples.",
      input: ["query"],
      available: true,
    },
    {
      name: "get_related_words",
      does: "Set expressions, compounds, derived words and similar words built from or around it.",
      input: ["query", 'level: "learner"'],
      available: true,
    },
  ],
  questions: [
    {
      question: "Is this the official Sõnaveeb?",
      answer:
        "No. It is an independent project that serves the dictionary's published data under CC BY 4.0. It is not affiliated with Eesti Keele Instituut. The dictionary itself is at sonaveeb.ee.",
    },
    {
      question: "Does it understand inflected forms?",
      answer:
        "Yes. “majas” finds maja, and the answer says that majas is its singular inessive. “läksin” finds minema.",
    },
  ],
};

export const JMDICT: Dictionary = {
  slug: "jmdict",
  credits: "jmdict",
  lang: "ja",
  glyph: "あ",
  name: "JMdict",
  status: "live",
  language: { english: "Japanese", native: "日本語" },
  publisher: {
    name: "Electronic Dictionary Research and Development Group",
    url: "https://www.edrdg.org",
  },
  dataset: "JMdict_e, the Japanese–English part of JMdict",
  access: "EDRDG release files, refreshed weekly",
  sourceUrl: "https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project",
  license: CC_BY_SA,
  notice:
    "JMdict and KANJIDIC2 are the property of the Electronic Dictionary Research and Development Group and are used in conformance with the Group's licence.",
  summary:
    "JMdict is the Japanese–English dictionary of the Electronic Dictionary Research and Development Group. With this MCP server, your assistant reads its entries: kanji forms, kana readings, parts of speech and English glosses.",
  nativeLine: "和英辞書 JMdict を AI アシスタントで。",
  searchTitle: "JMdict MCP server: the Japanese–English dictionary in Claude and ChatGPT",
  searchDescription:
    "Add JMdict, the Japanese–English dictionary of the EDRDG, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Kanji, readings and English glosses, looked up by kanji or kana. Free, no account.",
  keywords: [
    "JMdict MCP",
    "Japanese dictionary MCP server",
    "Japanese English dictionary Claude",
    "和英辞書",
    "EDRDG",
  ],
  prompts: [
    "What does 食べる mean?",
    "Which かみ is hair and which is paper?",
    "Is 一時 read いちじ or いっとき?",
    "Give me the readings of 日本.",
  ],
  flashcard: { term: "食べる", reading: "たべる", meaning: "to eat" },
  tools: [
    LOOKUP_TOOL,
    {
      name: "lookup_kanji",
      does: "Describes each kanji from KANJIDIC2: on and kun readings, meanings, stroke count, school grade, JLPT level and frequency.",
      input: ["characters"],
      available: true,
    },
  ],
  questions: [
    {
      question: "Does it understand conjugated verbs?",
      answer:
        "Not yet. Look up the dictionary form: 食べる, not 食べた. Your assistant usually does this for you.",
    },
    {
      question: "Why is the credit so long?",
      answer:
        "EDRDG's licence asks every display of its words to acknowledge the Group, link its licence and project page, and say what was changed. Each answer carries that text.",
    },
  ],
};

function sameAsFull(name: string): Question {
  return {
    question: "Is there a learner level?",
    answer: `No. ${name} has no separate entries for learners, so the learner level returns the same senses as the full one.`,
  };
}

export const BOKMALSORDBOKA: Dictionary = {
  slug: "bokmalsordboka",
  credits: "bokmålsordboka-and-nynorskordboka",
  lang: "nb",
  glyph: "å",
  name: "Bokmålsordboka",
  status: "live",
  language: { english: "Norwegian Bokmål", native: "norsk bokmål" },
  publisher: { name: "Universitetet i Bergen og Språkrådet", url: "https://ordbokene.no" },
  dataset: "Bokmålsordboka",
  access: "Ordbøkene API",
  sourceUrl: "https://ordbokene.no",
  license: CC_BY,
  summary:
    "Bokmålsordboka is the Norwegian Bokmål dictionary of the University of Bergen and the Language Council of Norway, published at ordbøkene.no. With this MCP server, your assistant reads its articles: every numbered sense, examples and compounds, from any form of a word.",
  nativeLine: "Bokmålsordboka i KI-assistenten din.",
  searchTitle: "Bokmålsordboka MCP server: the Norwegian Bokmål dictionary in Claude and ChatGPT",
  searchDescription:
    "Add Bokmålsordboka, the Norwegian Bokmål dictionary from ordbøkene.no, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Senses, examples and compounds from any form of a word. Free, no account.",
  keywords: ["Bokmålsordboka MCP", "Norwegian dictionary MCP server", "ordbøkene", "norsk ordbok"],
  prompts: [
    "What does “huset” mean?",
    "What is “gikk” the past tense of?",
    "What are the meanings of “by”?",
  ],
  flashcard: { term: "by", meaning: "town, city" },
  tools: [LOOKUP_TOOL],
  questions: [
    {
      question: "Is this the official ordbøkene.no?",
      answer:
        "No. It is an independent project that serves the dictionary through the open Ordbøkene API under CC BY 4.0. The dictionaries themselves are at ordbokene.no.",
    },
    {
      question: "What does it leave out?",
      answer:
        "Fixed expressions, etymology, pronunciation and inflection tables. Inflected forms still find their headword: “gikk” finds gå.",
    },
  ],
};

export const NYNORSKORDBOKA: Dictionary = {
  ...BOKMALSORDBOKA,
  slug: "nynorskordboka",
  lang: "nn",
  glyph: "ø",
  name: "Nynorskordboka",
  language: { english: "Norwegian Nynorsk", native: "norsk nynorsk" },
  dataset: "Nynorskordboka",
  summary:
    "Nynorskordboka is the Norwegian Nynorsk dictionary of the University of Bergen and the Language Council of Norway, published at ordbøkene.no. With this MCP server, your assistant reads its articles: every numbered sense, examples and compounds, from any form of a word.",
  nativeLine: "Nynorskordboka i KI-assistenten din.",
  searchTitle: "Nynorskordboka MCP server: the Norwegian Nynorsk dictionary in Claude and ChatGPT",
  searchDescription:
    "Add Nynorskordboka, the Norwegian Nynorsk dictionary from ordbøkene.no, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Senses, examples and compounds from any form of a word. Free, no account.",
  keywords: ["Nynorskordboka MCP", "Nynorsk dictionary MCP server", "ordbøkene", "nynorsk ordbok"],
  prompts: [
    "What does “husa” mean?",
    "What are the meanings of “fly”?",
    "Give me an example sentence with “for”.",
  ],
  flashcard: { term: "fly", meaning: "aeroplane; mountain" },
  questions: [
    {
      question: "Is this the official ordbøkene.no?",
      answer:
        "No. It is an independent project that serves the dictionary through the open Ordbøkene API under CC BY 4.0. The dictionaries themselves are at ordbokene.no.",
    },
    {
      question: "Is Bokmål here too?",
      answer:
        "Yes, as its own server: Bokmålsordboka. Add both if you read both written standards.",
    },
  ],
};

export const LEXIN: Dictionary = {
  slug: "lexin",
  credits: "lexin",
  lang: "sv",
  glyph: "ä",
  name: "Lexin",
  status: "live",
  language: { english: "Swedish", native: "svenska" },
  publisher: { name: "Institutet för språk och folkminnen", url: "https://www.isof.se" },
  dataset: "Lexin: Svenska ord, 4th version",
  access: "Isof download, refreshed monthly",
  sourceUrl: "https://lexin.nada.kth.se/lexin/",
  license: CC_BY,
  summary:
    "Lexin is the Swedish dictionary for learners, published by the Institute for Language and Folklore. With this MCP server, your assistant reads its articles: definitions in plain Swedish, examples, compounds and expressions, from any form of a word.",
  nativeLine: "Lexins svenska ordbok i din AI-assistent.",
  searchTitle: "Lexin MCP server: the Swedish dictionary in Claude and ChatGPT",
  searchDescription:
    "Add Lexin, the Swedish learner's dictionary of Isof, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Definitions, examples, compounds and expressions from any form of a word. Free, no account.",
  keywords: ["Lexin MCP", "Swedish dictionary MCP server", "svensk ordbok", "Isof Lexin"],
  prompts: [
    "What does “sprang” mean?",
    "What does “hr” stand for?",
    "What are the meanings of “fil”?",
  ],
  flashcard: { term: "springa", meaning: "to run" },
  tools: [LOOKUP_TOOL],
  questions: [
    {
      question: "Is this the official Lexin?",
      answer:
        "No. It is an independent project that serves Isof's published file under CC BY 4.0. Lexin itself is at lexin.nada.kth.se.",
    },
    {
      question: "Is there a learner level?",
      answer:
        "Lexin is already written for learners, so the learner level returns the same senses as the full one.",
    },
  ],
};

export const CEDICT: Dictionary = {
  slug: "cedict",
  credits: "cc-cedict",
  lang: "zh",
  glyph: "中",
  name: "CC-CEDICT",
  status: "soon",
  language: { english: "Chinese", native: "中文" },
  publisher: {
    name: "MDBG and the CC-CEDICT editors",
    url: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
  },
  dataset: "CC-CEDICT, Chinese–English",
  access: "MDBG download, refreshed by hand",
  sourceUrl: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
  license: CC_BY_SA,
  notice: "CC-CEDICT continues CEDICT by Paul Andrew Denisowski and is published by MDBG.",
  summary:
    "CC-CEDICT is the open Chinese–English dictionary published by MDBG. With this MCP server, your assistant reads its entries: simplified and traditional forms, pinyin and English definitions, looked up by characters or by pinyin.",
  nativeLine: "CC-CEDICT 汉英词典，在你的 AI 助手里。",
  searchTitle: "CC-CEDICT MCP server: the Chinese–English dictionary in Claude and ChatGPT",
  searchDescription:
    "Add CC-CEDICT, the open Chinese–English dictionary, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Simplified and traditional forms, pinyin and English definitions, looked up by characters or pinyin. Free, no account.",
  keywords: [
    "CC-CEDICT MCP",
    "Chinese dictionary MCP server",
    "Chinese English dictionary Claude",
    "汉英词典",
    "pinyin",
  ],
  prompts: [
    "What does 学习 mean?",
    "How is 學習 written in simplified characters?",
    "Which words are read “xuexi”?",
  ],
  flashcard: { term: "学习", reading: "xuéxí", meaning: "to learn; to study" },
  tools: [LOOKUP_TOOL],
  questions: [
    {
      question: "Can I look words up by pinyin?",
      answer:
        "Yes. 学习, 學習, xué xí, xue2xi2 and xuexi all find the same word. Pinyin without tones returns every tone.",
    },
  ],
};

export const WIKTIONNAIRE: Dictionary = {
  slug: "wiktionnaire",
  credits: "wiktionnaire-german-wiktionary-and-wikcionario",
  lang: "fr",
  glyph: "ç",
  name: "Wiktionnaire",
  status: "live",
  language: { english: "French", native: "français" },
  publisher: { name: "Wiktionnaire contributors", url: "https://fr.wiktionary.org" },
  dataset: "French entries of Wiktionnaire, through the Kaikki.org extraction",
  access: "Monthly dump",
  sourceUrl: "https://fr.wiktionary.org",
  license: CC_BY_SA,
  summary:
    "Wiktionnaire is the French Wiktionary, written by its contributors. With this MCP server, your assistant reads its French entries: senses, examples, synonyms and translations, from any form of a word, conjugated verbs included.",
  nativeLine: "Le Wiktionnaire dans votre assistant IA.",
  searchTitle: "Wiktionnaire MCP server: the French dictionary in Claude and ChatGPT",
  searchDescription:
    "Add Wiktionnaire, the French Wiktionary, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Senses, examples and translations from any form of a word. Free, no account.",
  keywords: [
    "Wiktionnaire MCP",
    "French dictionary MCP server",
    "dictionnaire français",
    "Wiktionary MCP",
  ],
  prompts: [
    "What does “mangeons” come from?",
    "What are the senses of “chat”?",
    "Give me an example sentence with “aujourd’hui”.",
  ],
  flashcard: { term: "pomme", meaning: "apple" },
  tools: [LOOKUP_TOOL],
  questions: [sameAsFull("Wiktionnaire")],
};

export const WIKTIONARY_DE: Dictionary = {
  slug: "wiktionary-de",
  credits: "wiktionnaire-german-wiktionary-and-wikcionario",
  lang: "de",
  glyph: "ß",
  name: "German Wiktionary",
  status: "live",
  language: { english: "German", native: "Deutsch" },
  publisher: { name: "German Wiktionary contributors", url: "https://de.wiktionary.org" },
  dataset: "German entries of the German Wiktionary, through the Kaikki.org extraction",
  access: "Monthly dump",
  sourceUrl: "https://de.wiktionary.org",
  license: CC_BY_SA,
  summary:
    "The German Wiktionary is written by its contributors in German. With this MCP server, your assistant reads its German entries: senses, examples, synonyms and translations, from any form of a word, with the case, number or tense it is.",
  nativeLine: "Das deutsche Wiktionary in deinem KI-Assistenten.",
  searchTitle: "German Wiktionary MCP server: the German dictionary in Claude and ChatGPT",
  searchDescription:
    "Add the German Wiktionary to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Senses, examples and translations from any form of a German word. Free, no account.",
  keywords: [
    "German Wiktionary MCP",
    "German dictionary MCP server",
    "deutsches Wörterbuch",
    "Wiktionary MCP",
  ],
  prompts: [
    "What is “ging” a form of?",
    "What are the meanings of “Kiefer”?",
    "Which case is “Hauses”?",
  ],
  flashcard: { term: "Baum", meaning: "tree" },
  tools: [LOOKUP_TOOL],
  questions: [sameAsFull("The German Wiktionary")],
};

export const WIKCIONARIO: Dictionary = {
  slug: "wikcionario",
  credits: "wiktionnaire-german-wiktionary-and-wikcionario",
  lang: "es",
  glyph: "ñ",
  name: "Wikcionario",
  status: "live",
  language: { english: "Spanish", native: "español" },
  publisher: { name: "Wikcionario contributors", url: "https://es.wiktionary.org" },
  dataset: "Spanish entries of Wikcionario, through the Kaikki.org extraction",
  access: "Monthly dump",
  sourceUrl: "https://es.wiktionary.org",
  license: CC_BY_SA,
  summary:
    "Wikcionario is the Spanish Wiktionary, written by its contributors. With this MCP server, your assistant reads its Spanish entries: senses, examples, synonyms and translations, from any form of a word, conjugated verbs included.",
  nativeLine: "El Wikcionario en tu asistente de IA.",
  searchTitle: "Wikcionario MCP server: the Spanish dictionary in Claude and ChatGPT",
  searchDescription:
    "Add Wikcionario, the Spanish Wiktionary, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Senses, examples and translations from any form of a word. Free, no account.",
  keywords: [
    "Wikcionario MCP",
    "Spanish dictionary MCP server",
    "diccionario español",
    "Wiktionary MCP",
  ],
  prompts: [
    "What is “comí” a form of?",
    "What are the senses of “banco”?",
    "Translate “perro” into English and Ukrainian.",
  ],
  flashcard: { term: "libro", meaning: "book" },
  tools: [LOOKUP_TOOL],
  questions: [sameAsFull("Wikcionario")],
};

export const WIKISLOWNIK: Dictionary = {
  slug: "wikislownik",
  credits: "wikisłownik",
  lang: "pl",
  glyph: "ł",
  name: "Wikisłownik",
  status: "live",
  language: { english: "Polish", native: "polski" },
  publisher: { name: "Wikisłownik contributors", url: "https://pl.wiktionary.org" },
  dataset: "Polish entries of Wikisłownik, through the Kaikki.org extraction",
  access: "Monthly dump, refreshed on the 4th",
  sourceUrl: "https://pl.wiktionary.org",
  license: CC_BY_SA,
  summary:
    "Wikisłownik is the Polish Wiktionary, written by its contributors. With this MCP server, your assistant reads its Polish entries: senses, examples, synonyms and translations, from any form of a word.",
  nativeLine: "Wikisłownik w Twoim asystencie AI.",
  searchTitle: "Wikisłownik MCP server: the Polish dictionary in Claude and ChatGPT",
  searchDescription:
    "Add Wikisłownik, the Polish Wiktionary, to Claude, ChatGPT, VS Code or Cursor as a remote MCP server. Senses, examples and translations from any form of a word. Free, no account.",
  keywords: ["Wikisłownik MCP", "Polish dictionary MCP server", "słownik polski", "Wiktionary MCP"],
  prompts: [
    "What does “psa” mean?",
    "What are the senses of “kot”?",
    "Give me an example sentence with “być”.",
  ],
  flashcard: { term: "kot", meaning: "cat" },
  tools: [LOOKUP_TOOL],
  questions: [sameAsFull("Wikisłownik")],
};

export const DICTIONARIES: Dictionary[] = [
  SONAVEEB,
  WIKTIONNAIRE,
  WIKTIONARY_DE,
  JMDICT,
  BOKMALSORDBOKA,
  NYNORSKORDBOKA,
  WIKISLOWNIK,
  WIKCIONARIO,
  LEXIN,
  CEDICT,
];

export function endpointUrl(dictionary: Dictionary): string {
  return `${SITE_ORIGIN}/${dictionary.slug}/mcp`;
}

export function serverFor(dictionary: Dictionary): Server {
  return {
    name: dictionary.slug,
    displayName: dictionary.name,
    description: `${dictionary.language.english} dictionary`,
    url: endpointUrl(dictionary),
  };
}

export function dictionaryPath(dictionary: Dictionary): string {
  return `/${dictionary.slug}`;
}

export function dictionaryUrl(dictionary: Dictionary): string {
  return `${SITE_ORIGIN}${dictionaryPath(dictionary)}`;
}

export function isLive(dictionary: Dictionary): boolean {
  return dictionary.status === "live";
}
