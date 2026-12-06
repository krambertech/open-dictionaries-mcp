export interface Endpoints {
  sonaveeb: URL;
  bokmal: URL;
  nynorsk: URL;
}

export function landingPage(endpoints: Endpoints): Response {
  const text = `Open Dictionaries MCP

Add a dictionary to Claude, ChatGPT or any MCP client by pasting its URL.

Sõnaveeb (Estonian): ${endpoints.sonaveeb.href}
Bokmålsordboka (Norwegian Bokmål): ${endpoints.bokmal.href}
Nynorskordboka (Norwegian Nynorsk): ${endpoints.nynorsk.href}

Dictionary data:
- EKI ühendsõnastik, Eesti Keele Instituut, through Sõnaveeb and the Ekilex API. License: CC BY 4.0.
- Bokmålsordboka and Nynorskordboka, Universitetet i Bergen og Språkrådet, ordbøkene.no. License: CC BY 4.0.
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
