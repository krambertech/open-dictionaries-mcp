export function landingPage(sonaveebEndpoint: URL): Response {
  const text = `Open Dictionaries MCP

Add a dictionary to Claude, ChatGPT or any MCP client by pasting its URL.

Sõnaveeb (Estonian): ${sonaveebEndpoint.href}

Dictionary data: EKI ühendsõnastik, Eesti Keele Instituut, through Sõnaveeb and the Ekilex API. License: CC BY 4.0.
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
