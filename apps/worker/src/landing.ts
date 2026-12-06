export interface Endpoints {
  sonaveeb: URL;
  bokmal: URL;
  nynorsk: URL;
  jmdict: URL;
  wikislownik: URL;
  lexin: URL;
  cedict: URL;
  wiktionnaire: URL;
  germanWiktionary: URL;
  wikcionario: URL;
}

export function landingPage(endpoints: Endpoints): Response {
  const text = `Open Dictionaries MCP

Add a dictionary to Claude, ChatGPT or any MCP client by pasting its URL.

Sõnaveeb (Estonian): ${endpoints.sonaveeb.href}
Bokmålsordboka (Norwegian Bokmål): ${endpoints.bokmal.href}
Nynorskordboka (Norwegian Nynorsk): ${endpoints.nynorsk.href}
JMdict (Japanese–English) and KANJIDIC2 (kanji): ${endpoints.jmdict.href}
Wikisłownik (Polish): ${endpoints.wikislownik.href}
Lexin (Swedish): ${endpoints.lexin.href}
CC-CEDICT (Chinese–English): ${endpoints.cedict.href}
Wiktionnaire (French): ${endpoints.wiktionnaire.href}
German Wiktionary (German): ${endpoints.germanWiktionary.href}
Wikcionario (Spanish): ${endpoints.wikcionario.href}

Dictionary data:
- EKI ühendsõnastik, Eesti Keele Instituut, through Sõnaveeb and the Ekilex API. License: CC BY 4.0.
- Bokmålsordboka and Nynorskordboka, Universitetet i Bergen og Språkrådet, ordbøkene.no. License: CC BY 4.0.
- JMdict: this site uses the JMdict dictionary file. It is the property of the Electronic Dictionary Research and Development Group and is used in conformance with the Group's licence (https://www.edrdg.org/edrdg/licence.html). Project: https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project. License: CC BY-SA 4.0.
- KANJIDIC2: this site uses the KANJIDIC2 kanji file. It is the property of the Electronic Dictionary Research and Development Group and is used in conformance with the Group's licence (https://www.edrdg.org/edrdg/licence.html). Project: https://www.edrdg.org/wiki/index.php/KANJIDIC_Project. License: CC BY-SA 4.0.
- Wikisłownik contributors, through Kaikki.org and wiktextract. License: CC BY-SA 4.0.
- Lexin: Svenska ord, Institutet för språk och folkminnen (Isof), revised at Göteborgs universitet. License: CC BY 4.0.
- CC-CEDICT, published by MDBG (https://www.mdbg.net/chinese/dictionary?page=cc-cedict), a continuation of CEDICT by Paul Andrew Denisowski. License: CC BY-SA 4.0.
- Wiktionnaire, German Wiktionary and Wikcionario contributors, through Kaikki.org and wiktextract. License: CC BY-SA 4.0.
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
