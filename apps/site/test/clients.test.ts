import { describe, expect, it } from "vitest";
import { DICTIONARIES, SONAVEEB, isLive, serverFor } from "../src/data/catalog";
import {
  claudeAddLink,
  clientGuides,
  gooseInstallLink,
  grokBuildInstallLink,
  lmStudioInstallLink,
  moreClientGuides,
  stepHtml,
  vscodeInstallLink,
} from "../src/data/clients";

const server = serverFor(SONAVEEB);

function decodeBase64Json(value: string): unknown {
  const bytes = Uint8Array.from(atob(value), (character) => character.codePointAt(0) ?? 0);
  return JSON.parse(new TextDecoder().decode(bytes));
}

describe("install links", () => {
  it("prefills Claude's custom connector form with the name and URL", () => {
    const link = new URL(claudeAddLink(server));
    expect(link.origin + link.pathname).toBe("https://claude.ai/customize/connectors");
    expect(link.searchParams.get("modal")).toBe("add-custom-connector");
    expect(link.searchParams.get("connectorName")).toBe("Sõnaveeb");
    expect(link.searchParams.get("connectorUrl")).toBe("https://dict.lymi.app/sonaveeb/mcp");
  });

  it("gives VS Code the server as URL-encoded JSON", () => {
    const link = vscodeInstallLink(server);
    expect(link.startsWith("vscode:mcp/install?")).toBe(true);
    const config = JSON.parse(decodeURIComponent(link.slice("vscode:mcp/install?".length)));
    expect(config).toEqual({
      name: "sonaveeb",
      type: "http",
      url: "https://dict.lymi.app/sonaveeb/mcp",
    });
  });

  it("gives Grok and LM Studio the server as base64 JSON", () => {
    for (const href of [grokBuildInstallLink(server), lmStudioInstallLink(server)]) {
      const link = new URL(href);
      expect(link.searchParams.get("name")).toBe("sonaveeb");
      expect(decodeBase64Json(link.searchParams.get("config") ?? "")).toEqual({
        url: "https://dict.lymi.app/sonaveeb/mcp",
      });
    }
  });

  it("encodes non-ASCII names and spaces for goose", () => {
    const link = gooseInstallLink(server);
    expect(link).toContain("name=S%C3%B5naveeb");
    expect(link).toContain("description=Estonian%20dictionary");
    expect(new URL(link).searchParams.get("type")).toBe("streamable_http");
  });
});

describe("guides", () => {
  it("gives every assistant a unique id and puts the server URL in every snippet", () => {
    const guides = [...clientGuides(server), ...moreClientGuides(server)];
    expect(new Set(guides.map((guide) => guide.id)).size).toBe(guides.length);
    const snippets = guides.flatMap((guide) => (guide.snippet ? [guide.snippet.code] : []));
    expect(snippets.length).toBeGreaterThan(0);
    for (const code of snippets) expect(code).toContain(server.url);
  });

  it("builds a server for every live dictionary at its own path", () => {
    for (const dictionary of DICTIONARIES.filter(isLive)) {
      expect(serverFor(dictionary).url).toBe(`https://dict.lymi.app/${dictionary.slug}/mcp`);
    }
  });
});

describe("stepHtml", () => {
  it("marks UI labels and code, and escapes everything else", () => {
    expect(stepHtml("Open **Settings** and add `--scope user` <now>")).toBe(
      'Open <b class="ui">Settings</b> and add <code>--scope user</code> &lt;now&gt;',
    );
  });
});
