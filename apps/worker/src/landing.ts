export function landingPage(endpoints: { sonaveeb: URL; jmdict: URL }): Response {
  const text = `Open Dictionaries MCP

Add a dictionary to Claude, ChatGPT or any MCP client by pasting its URL.

Sõnaveeb (Estonian): ${endpoints.sonaveeb.href}
JMdict (Japanese–English): ${endpoints.jmdict.href}

Sõnaveeb data: EKI ühendsõnastik, Eesti Keele Instituut, through Sõnaveeb and the Ekilex API. License: CC BY 4.0.

JMdict data: this site uses the JMdict dictionary file. It is the property of the Electronic Dictionary Research and Development Group and is used in conformance with the Group's licence (https://www.edrdg.org/edrdg/licence.html). Project: https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project. License: CC BY-SA 4.0.
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
