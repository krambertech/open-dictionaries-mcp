export interface Endpoints {
  sonaveeb: URL;
  wikislownik: URL;
}

export function landingPage({ sonaveeb, wikislownik }: Endpoints): Response {
  const text = `Open Dictionaries MCP

Add a dictionary to Claude, ChatGPT or any MCP client by pasting its URL.

Sõnaveeb (Estonian): ${sonaveeb.href}
Wikisłownik (Polish): ${wikislownik.href}

Dictionary data:
- Sõnaveeb: EKI ühendsõnastik, Eesti Keele Instituut, through Sõnaveeb and the Ekilex API. License: CC BY 4.0.
- Wikisłownik: Wikisłownik contributors, through Kaikki.org and wiktextract. License: CC BY-SA 4.0.
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
