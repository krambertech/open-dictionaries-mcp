export const SITE_ORIGIN = "https://dict.lymi.app";
export const SITE_NAME = "Open Dictionaries";
export const REPOSITORY_URL = "https://github.com/krambertech/open-dictionaries-mcp";
export const ISSUES_URL = `${REPOSITORY_URL}/issues`;
export const SUGGEST_URL = `${REPOSITORY_URL}/issues/new?title=Dictionary%20suggestion%3A%20`;
export const MAKER = { name: "Lymi", url: "https://lymi.app" };

export type DictionaryStatus = "early-access" | "in-progress";

export interface ToolRow {
  name: string;
  does: string;
  input: string[];
  available: boolean;
}

export interface Question {
  question: string;
  answer: string;
}

export interface SiteDictionary {
  slug: string;
  name: string;
  serverName: string;
  language: { code: string; english: string; native: string };
  publisher: { name: string; shortName: string; url: string };
  dataset: string;
  access: string;
  sourceUrl: string;
  license: { name: string; url: string };
  status: DictionaryStatus;
  icon: string;
  creditLine: string;
  summary: string;
  nativeSummary?: string;
  searchTitle: string;
  searchDescription: string;
  shareImage: string;
  prompts: string[];
  tools: ToolRow[];
  changes: string[];
  questions: Question[];
  acknowledgement?: Acknowledgement;
}

export interface Acknowledgement {
  text: string;
  links: { name: string; url: string }[];
}

export const SONAVEEB: SiteDictionary = {
  slug: "et",
  name: "Sõnaveeb",
  serverName: "sonaveeb",
  language: { code: "et", english: "Estonian", native: "eesti keel" },
  publisher: { name: "Eesti Keele Instituut (EKI)", shortName: "EKI", url: "https://eki.ee" },
  dataset: "EKI ühendsõnastik 2026",
  access: "Ekilex API",
  sourceUrl: "https://sonaveeb.ee",
  license: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  status: "early-access",
  icon: "/icons/et.svg",
  creditLine:
    "Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0.",
  summary:
    "The Estonian dictionary of the Institute of the Estonian Language. Your assistant gets each word's senses, examples, synonyms and translations, from any form of the word.",
  nativeSummary: "Eesti keele sõnaraamat MCP-serverina: Sõnaveebi andmed sinu AI-assistendis.",
  searchTitle:
    "Sõnaveeb MCP server: Estonian dictionary for Claude and ChatGPT · eesti keele sõnaraamat",
  searchDescription:
    "Add Sõnaveeb, the Estonian dictionary of the Institute of the Estonian Language (EKI), to Claude, ChatGPT, VS Code or Grok Build as a remote MCP server. Eesti keele sõnaraamat MCP: meanings, examples, synonyms and translations from the Ekilex API. Free and open source.",
  shareImage: "/og/et.png",
  prompts: [
    "What does “majas” mean?",
    "Give me example sentences with “minema”.",
    "What are the senses of “tee”?",
    "How do you say “maja” in English and Ukrainian?",
    "Is “vist” one word or two homonyms?",
  ],
  tools: [
    {
      name: "lookup_word",
      does: "Finds every published sense of a word from any of its forms.",
      input: ["query", 'level: "learner"'],
      available: true,
    },
    {
      name: "get_word_forms",
      does: "The full paradigm, with Estonian and English case names.",
      input: ["word"],
      available: false,
    },
    {
      name: "search_words",
      does: "Headwords that match a pattern such as maja*.",
      input: ["pattern"],
      available: false,
    },
  ],
  changes: [
    "Keeps only what Sõnaveeb publishes, and only the EKI combined dictionary.",
    "Leaves out collocations, etymology, notes and images.",
    "Reformats entries as plain text and structured JSON.",
    "Adds English names for parts of speech and grammatical cases.",
  ],
  questions: [
    {
      question: "Is this the official Sõnaveeb?",
      answer:
        "No. It is an independent project that serves EKI's published data under CC BY 4.0. It is not affiliated with Eesti Keele Instituut. The dictionary itself is at sonaveeb.ee.",
    },
    {
      question: "Does it understand inflected forms?",
      answer:
        "Yes. Ask about any form of a word. “majas” finds maja, and the answer says that majas is its singular inessive.",
    },
  ],
};

const ORDBOKENE_PUBLISHER = {
  name: "Universitetet i Bergen og Språkrådet",
  shortName: "UiB and Språkrådet",
  url: "https://ordbokene.no",
};

const ORDBOKENE_LICENSE = {
  name: "CC BY 4.0",
  url: "https://creativecommons.org/licenses/by/4.0/",
};

const ORDBOKENE_CHANGES = [
  "Shows explanations, examples and compounds, numbered as ordbokene.no numbers them.",
  "Leaves out fixed expressions, etymology, pronunciation and inflection tables.",
  "Expands the dictionary's abbreviations and adds English names for parts of speech and forms.",
  "Reformats entries as plain text and structured JSON.",
];

const ORDBOKENE_TOOLS: ToolRow[] = [
  {
    name: "lookup_word",
    does: "Finds every sense of a word from any of its forms.",
    input: ["query"],
    available: true,
  },
];

function ordbokeneQuestions(name: string): Question[] {
  return [
    {
      question: `Is this the official ${name}?`,
      answer:
        "No. It is an independent project that serves the dictionary under CC BY 4.0. It is not affiliated with Universitetet i Bergen or Språkrådet. The dictionary itself is at ordbokene.no.",
    },
    {
      question: "Does it understand inflected forms?",
      answer:
        "Yes. Ask about any form of a word. “huset” finds hus, and the answer says that huset is its definite singular.",
    },
  ];
}

export const BOKMAL: SiteDictionary = {
  slug: "nb",
  name: "Bokmålsordboka",
  serverName: "bokmalsordboka",
  language: { code: "nb", english: "Norwegian Bokmål", native: "norsk bokmål" },
  publisher: ORDBOKENE_PUBLISHER,
  dataset: "Bokmålsordboka",
  access: "Ordbøkene API",
  sourceUrl: "https://ordbokene.no",
  license: ORDBOKENE_LICENSE,
  status: "early-access",
  icon: "/icons/nb.svg",
  creditLine:
    "Source: Bokmålsordboka, Universitetet i Bergen og Språkrådet, via ordbøkene.no. CC BY 4.0.",
  summary:
    "The Norwegian Bokmål dictionary of the University of Bergen and the Language Council of Norway. Your assistant gets each word's senses, examples and compounds, from any form of the word.",
  nativeSummary:
    "Bokmålsordboka som MCP-server: ordbokdata fra Universitetet i Bergen og Språkrådet i KI-assistenten din.",
  searchTitle:
    "Bokmålsordboka MCP server: Norwegian dictionary for Claude and ChatGPT · ordbok for bokmål",
  searchDescription:
    "Add Bokmålsordboka, the Norwegian Bokmål dictionary of the University of Bergen and Språkrådet, to Claude, ChatGPT, VS Code or Grok Build as a remote MCP server. Meanings, examples and compounds from the Ordbøkene API. Free and open source.",
  shareImage: "/og/nb.png",
  prompts: [
    "What does “huset” mean?",
    "Give me example sentences with “gå”.",
    "What are the senses of “kløver”?",
    "What does “periodevis” mean?",
  ],
  tools: ORDBOKENE_TOOLS,
  changes: ORDBOKENE_CHANGES,
  questions: ordbokeneQuestions("Bokmålsordboka"),
};

export const NYNORSK: SiteDictionary = {
  slug: "nn",
  name: "Nynorskordboka",
  serverName: "nynorskordboka",
  language: { code: "nn", english: "Norwegian Nynorsk", native: "norsk nynorsk" },
  publisher: ORDBOKENE_PUBLISHER,
  dataset: "Nynorskordboka",
  access: "Ordbøkene API",
  sourceUrl: "https://ordbokene.no",
  license: ORDBOKENE_LICENSE,
  status: "early-access",
  icon: "/icons/nn.svg",
  creditLine:
    "Source: Nynorskordboka, Universitetet i Bergen og Språkrådet, via ordbøkene.no. CC BY 4.0.",
  summary:
    "The Norwegian Nynorsk dictionary of the University of Bergen and the Language Council of Norway. Your assistant gets each word's senses, examples and compounds, from any form of the word.",
  nativeSummary:
    "Nynorskordboka som MCP-tenar: ordbokdata frå Universitetet i Bergen og Språkrådet i KI-assistenten din.",
  searchTitle:
    "Nynorskordboka MCP server: Norwegian dictionary for Claude and ChatGPT · ordbok for nynorsk",
  searchDescription:
    "Add Nynorskordboka, the Norwegian Nynorsk dictionary of the University of Bergen and Språkrådet, to Claude, ChatGPT, VS Code or Grok Build as a remote MCP server. Meanings, examples and compounds from the Ordbøkene API. Free and open source.",
  shareImage: "/og/nn.png",
  prompts: [
    "What does “huset” mean in Nynorsk?",
    "Give me example sentences with “gå”.",
    "What does “ikkje” mean?",
    "What are the senses of “ord”?",
  ],
  tools: ORDBOKENE_TOOLS,
  changes: ORDBOKENE_CHANGES,
  questions: ordbokeneQuestions("Nynorskordboka"),
};

export const JMDICT: SiteDictionary = {
  slug: "ja",
  name: "JMdict",
  serverName: "jmdict",
  language: { code: "ja", english: "Japanese", native: "日本語" },
  publisher: {
    name: "Electronic Dictionary Research and Development Group (EDRDG)",
    shortName: "EDRDG",
    url: "https://www.edrdg.org",
  },
  dataset: "JMdict_e, the Japanese–English part of JMdict",
  access: "EDRDG bulk download, refreshed weekly",
  sourceUrl: "https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project",
  license: { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  status: "in-progress",
  icon: "/icons/ja.svg",
  creditLine: "",
  summary:
    "The Japanese–English dictionary of the EDRDG, with readings and English glosses, plus KANJIDIC2 for single kanji.",
  searchTitle: "",
  searchDescription: "",
  shareImage: "/og/home.png",
  prompts: [],
  tools: [],
  changes: [],
  questions: [],
  acknowledgement: {
    text: "JMdict and KANJIDIC2 are the property of the Electronic Dictionary Research and Development Group and are used in conformance with the Group's licence.",
    links: [
      { name: "Licence", url: "https://www.edrdg.org/edrdg/licence.html" },
      {
        name: "JMdict project",
        url: "https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project",
      },
      { name: "KANJIDIC2 project", url: "https://www.edrdg.org/wiki/index.php/KANJIDIC_Project" },
    ],
  },
};

export const WIKISLOWNIK: SiteDictionary = {
  slug: "pl",
  name: "Wikisłownik",
  serverName: "wikislownik",
  language: { code: "pl", english: "Polish", native: "polski" },
  publisher: {
    name: "Wikisłownik contributors",
    shortName: "Wikisłownik contributors",
    url: "https://pl.wiktionary.org",
  },
  dataset: "Polish entries of the Kaikki.org wiktextract extraction of Wikisłownik",
  access: "Kaikki.org bulk download, refreshed monthly",
  sourceUrl: "https://pl.wiktionary.org",
  license: { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  status: "in-progress",
  icon: "/icons/pl.svg",
  creditLine: "",
  summary:
    "The Polish Wiktionary, written by its contributors, with senses, examples, synonyms and translations.",
  searchTitle: "",
  searchDescription: "",
  shareImage: "/og/home.png",
  prompts: [],
  tools: [],
  changes: [],
  questions: [],
};

export const LEXIN: SiteDictionary = {
  slug: "sv",
  name: "Lexin",
  serverName: "lexin",
  language: { code: "sv", english: "Swedish", native: "svenska" },
  publisher: {
    name: "Institutet för språk och folkminnen (Isof)",
    shortName: "Isof",
    url: "https://www.isof.se",
  },
  dataset: "Lexin: Svenska ord, 4th version, revised at Göteborgs universitet for Isof",
  access: "Isof bulk download",
  sourceUrl: "https://lexin.nada.kth.se/lexin/",
  license: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  status: "in-progress",
  icon: "/icons/sv.svg",
  creditLine: "",
  summary:
    "Lexin's Swedish dictionary for learners, with definitions, inflected forms, examples and compounds.",
  searchTitle: "",
  searchDescription: "",
  shareImage: "/og/home.png",
  prompts: [],
  tools: [],
  changes: [],
  questions: [],
};

export const CEDICT: SiteDictionary = {
  slug: "zh",
  name: "CC-CEDICT",
  serverName: "cedict",
  language: { code: "zh", english: "Chinese", native: "中文" },
  publisher: {
    name: "MDBG and the CC-CEDICT editors",
    shortName: "MDBG",
    url: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
  },
  dataset: "CC-CEDICT, Chinese–English, simplified and traditional forms with Mandarin pinyin",
  access: "MDBG export, downloaded and loaded by hand",
  sourceUrl: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
  license: { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  status: "in-progress",
  icon: "/icons/zh.svg",
  creditLine: "",
  summary:
    "The community Chinese–English dictionary, with simplified and traditional forms and pinyin.",
  searchTitle: "",
  searchDescription: "",
  shareImage: "/og/home.png",
  prompts: [],
  tools: [],
  changes: [],
  questions: [],
  acknowledgement: {
    text: "CC-CEDICT is published by MDBG and continues CEDICT by Paul Andrew Denisowski.",
    links: [
      { name: "Download page", url: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict" },
    ],
  },
};

function wiktionaryEdition(
  slug: string,
  name: string,
  language: SiteDictionary["language"],
  icon: string,
): SiteDictionary {
  return {
    slug,
    name,
    serverName: `wiktionary-${slug}`,
    language,
    publisher: {
      name: `${name} contributors`,
      shortName: `${name} contributors`,
      url: `https://${slug}.wiktionary.org`,
    },
    dataset: `The ${language.english} entries of the Kaikki.org wiktextract extraction of ${name}`,
    access: "Kaikki.org bulk download, refreshed monthly",
    sourceUrl: `https://${slug}.wiktionary.org`,
    license: { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    status: "in-progress",
    icon,
    creditLine: "",
    summary: `The ${language.english} Wiktionary, written by its contributors, with senses, examples, synonyms and translations.`,
    searchTitle: "",
    searchDescription: "",
    shareImage: "/og/home.png",
    prompts: [],
    tools: [],
    changes: [],
    questions: [],
  };
}

export const WIKTIONNAIRE = wiktionaryEdition(
  "fr",
  "Wiktionnaire",
  { code: "fr", english: "French", native: "français" },
  "/icons/fr.svg",
);

export const GERMAN_WIKTIONARY = wiktionaryEdition(
  "de",
  "German Wiktionary",
  { code: "de", english: "German", native: "Deutsch" },
  "/icons/de.svg",
);

export const WIKCIONARIO = wiktionaryEdition(
  "es",
  "Wikcionario",
  { code: "es", english: "Spanish", native: "español" },
  "/icons/es.svg",
);

export const DICTIONARIES: SiteDictionary[] = [
  SONAVEEB,
  BOKMAL,
  NYNORSK,
  JMDICT,
  WIKISLOWNIK,
  LEXIN,
  CEDICT,
  WIKTIONNAIRE,
  GERMAN_WIKTIONARY,
  WIKCIONARIO,
];

export function isLive(dictionary: SiteDictionary): boolean {
  return dictionary.status !== "in-progress";
}

export function endpointPath(dictionary: SiteDictionary): string {
  return `/${dictionary.slug}/mcp`;
}

export function pagePath(dictionary: SiteDictionary): string {
  return `/${dictionary.slug}`;
}
