export interface ClientAction {
  label: string;
  href: string;
}

export interface Snippet {
  label: string;
  code: string;
}

export interface ClientGuide {
  id: string;
  name: string;
  logo: string;
  kind: "app" | "editor" | "terminal";
  note: string;
  steps: string[];
  action?: ClientAction;
  snippet?: Snippet;
  docs: string;
  docsLabel?: string;
}

export interface Server {
  name: string;
  displayName: string;
  description: string;
  url: string;
}

function base64(text: string): string {
  return btoa(String.fromCodePoint(...new TextEncoder().encode(text)));
}

export function claudeAddLink(server: Server): string {
  const query = new URLSearchParams({
    modal: "add-custom-connector",
    connectorName: server.displayName,
    connectorUrl: server.url,
  });
  return `https://claude.ai/customize/connectors?${query}`;
}

export function vscodeInstallLink(server: Server): string {
  const config = JSON.stringify({ name: server.name, type: "http", url: server.url });
  return `vscode:mcp/install?${encodeURIComponent(config)}`;
}

export function grokBuildInstallLink(server: Server): string {
  const config = encodeURIComponent(base64(JSON.stringify({ url: server.url })));
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeURIComponent(server.name)}&config=${config}`;
}

export function gooseInstallLink(server: Server): string {
  const query = new URLSearchParams({
    url: server.url,
    type: "streamable_http",
    id: server.name,
    name: server.displayName,
    description: server.description,
  });
  return `goose://extension?${query.toString().replaceAll("+", "%20")}`;
}

export function lmStudioInstallLink(server: Server): string {
  const config = encodeURIComponent(base64(JSON.stringify({ url: server.url })));
  return `lmstudio://add_mcp?name=${encodeURIComponent(server.name)}&config=${config}`;
}

export function clientGuides(server: Server): ClientGuide[] {
  return [
    {
      id: "claude",
      name: "Claude",
      logo: "/clients/claude.svg",
      kind: "app",
      note: "Claude on the web and the desktop app. Free plans allow one custom connector. On Team and Enterprise plans, an owner adds it for everyone.",
      action: { label: "Open Claude with the URL filled in", href: claudeAddLink(server) },
      steps: [
        "Open **Customize** → **Connectors**, or use the button below.",
        "Choose **Add**, then **Add custom connector**, and paste the URL.",
        "Under **Sign-in method**, choose **No sign-in**, then **Add**.",
        `In a chat, open **+** → **Connectors** and turn on ${server.displayName}.`,
      ],
      docs: "https://support.claude.com/en/articles/11175166",
    },
    {
      id: "chatgpt",
      name: "ChatGPT",
      logo: "/clients/chatgpt.svg",
      kind: "app",
      note: "ChatGPT on the web, on Pro, Business, Enterprise and Edu plans. On Business, an admin adds it.",
      action: { label: "Open ChatGPT plugins", href: "https://chatgpt.com/plugins" },
      steps: [
        "In **Plugins**, choose **+** → **Add custom MCP server**.",
        `Name it ${server.displayName} and paste the URL under **Connection**.`,
        "Set authentication to **No authentication**, tick **I understand and want to continue**, then **Create as a plugin**.",
        `Install the plugin. In a chat, type **@** and pick ${server.displayName}.`,
      ],
      docs: "https://help.openai.com/en/articles/12584461",
    },
    {
      id: "claude-code",
      name: "Claude Code",
      logo: "/clients/claude-code.svg",
      kind: "terminal",
      note: "Add `--scope user` to use it in every project, not only the current one.",
      steps: ["Run this in a terminal:"],
      snippet: {
        label: "Terminal",
        code: `claude mcp add --transport http ${server.name} ${server.url}`,
      },
      docs: "https://code.claude.com/docs/en/mcp",
    },
    {
      id: "vscode",
      name: "VS Code",
      logo: "/clients/vscode.svg",
      kind: "editor",
      note: "VS Code with GitHub Copilot.",
      action: { label: "Install in VS Code", href: vscodeInstallLink(server) },
      steps: [
        "Use the button below, or run **MCP: Add Server** from the Command Palette, choose **HTTP** and paste the URL.",
        "Or add it to your workspace:",
      ],
      snippet: {
        label: ".vscode/mcp.json",
        code: JSON.stringify(
          { servers: { [server.name]: { type: "http", url: server.url } } },
          null,
          2,
        ),
      },
      docs: "https://code.visualstudio.com/docs/copilot/reference/mcp-configuration",
    },
    {
      id: "grok-build",
      name: "Grok",
      logo: "/clients/grok-build.svg",
      kind: "editor",
      note: "Grok Build, formerly Cursor. It still reads Cursor's mcp.json files.",
      action: { label: "Add to Grok", href: grokBuildInstallLink(server) },
      steps: [
        "Use the button below, or add the server to `~/.cursor/mcp.json` for every project, or `.cursor/mcp.json` for one:",
      ],
      snippet: {
        label: "mcp.json",
        code: JSON.stringify({ mcpServers: { [server.name]: { url: server.url } } }, null, 2),
      },
      docs: "https://docs.grok.com/build/agents-window/mcp",
    },
    {
      id: "codex",
      name: "Codex",
      logo: "/clients/chatgpt.svg",
      kind: "terminal",
      note: "The Codex CLI and IDE extension. In the Codex app, open **Settings** → **MCP servers** → **Add server** and choose **Streamable HTTP**.",
      steps: ["Run this in a terminal:"],
      snippet: { label: "Terminal", code: `codex mcp add ${server.name} --url ${server.url}` },
      docs: "https://learn.chatgpt.com/docs/extend/mcp",
    },
    {
      id: "other",
      name: "Other",
      logo: "",
      kind: "app",
      note: "Any client that supports remote MCP servers. Gemini CLI, Zed, goose, LM Studio, Perplexity and Vibe all do.",
      steps: [
        "Add a remote MCP server with the URL above.",
        "Choose **Streamable HTTP** as the transport, if asked.",
        "Choose **No authentication**. The server needs no key and no sign-in.",
      ],
      snippet: {
        label: "Gemini CLI",
        code: `gemini mcp add --transport http ${server.name} ${server.url}`,
      },
      docs: "/docs/connect",
      docsLabel: "Steps for more assistants",
    },
  ];
}

export function moreClientGuides(server: Server): ClientGuide[] {
  return [
    {
      id: "gemini-cli",
      name: "Gemini CLI",
      logo: "",
      kind: "terminal",
      note: "Add `-s user` to use it in every project, not only the current one.",
      steps: ["Run this in a terminal:"],
      snippet: {
        label: "Terminal",
        code: `gemini mcp add --transport http ${server.name} ${server.url}`,
      },
      docs: "https://geminicli.com/docs/tools/mcp-server/",
    },
    {
      id: "zed",
      name: "Zed",
      logo: "",
      kind: "editor",
      note: "Zed's agent panel.",
      steps: [
        "Open **Settings** → **AI** → **MCP Servers**, choose **Add Server**, then **Add Remote Server**, and paste the URL.",
        "Or add it to your settings.json:",
      ],
      snippet: {
        label: "settings.json",
        code: JSON.stringify({ context_servers: { [server.name]: { url: server.url } } }, null, 2),
      },
      docs: "https://zed.dev/docs/ai/mcp",
    },
    {
      id: "goose",
      name: "goose",
      logo: "",
      kind: "app",
      note: "The goose desktop app.",
      action: { label: "Add to goose", href: gooseInstallLink(server) },
      steps: ["Use the button below. goose asks you to confirm the extension."],
      docs: "https://goose-docs.ai/docs/getting-started/using-extensions",
    },
    {
      id: "lm-studio",
      name: "LM Studio",
      logo: "",
      kind: "app",
      note: "LM Studio with a model that supports tool calls.",
      action: { label: "Add to LM Studio", href: lmStudioInstallLink(server) },
      steps: [
        "Use the button below, or open the **Program** tab → **Install** → **Edit mcp.json** and add:",
      ],
      snippet: {
        label: "mcp.json",
        code: JSON.stringify({ mcpServers: { [server.name]: { url: server.url } } }, null, 2),
      },
      docs: "https://lmstudio.ai/docs/app/mcp",
    },
    {
      id: "vibe",
      name: "Vibe",
      logo: "",
      kind: "app",
      note: "Mistral's Vibe, formerly Le Chat. Only admins can add connectors. On Free, Pro and Student plans, the account owner is the admin.",
      steps: [
        "Open **Connectors** and choose **+ Add Connector**, then the **Custom MCP Connector** tab.",
        `Name it ${server.name}, with no spaces, and paste the URL under **Server URL**.`,
        "Choose **Connect**. Vibe detects that no sign-in is needed.",
      ],
      docs: "https://docs.mistral.ai/vibe/work/connectors/mcp-connectors",
    },
    {
      id: "perplexity",
      name: "Perplexity",
      logo: "",
      kind: "app",
      note: "In an organization, an admin first turns on **Allow members to add custom connectors**.",
      action: {
        label: "Open Perplexity plugins",
        href: "https://www.perplexity.ai/computer/plugins",
      },
      steps: [
        "Choose **Add custom** → **Add MCP connector** → **Remote**.",
        `Name it ${server.displayName} and paste the URL under **MCP server URL**.`,
        "Under **Advanced**, set **Authentication** to **None**, then save.",
      ],
      docs: "https://www.perplexity.ai/help-center/en/articles/13915507",
    },
    {
      id: "devin-desktop",
      name: "Devin Desktop",
      logo: "",
      kind: "editor",
      note: "Formerly Windsurf.",
      steps: [
        "Add a remote MCP server in the MCP settings and paste the URL.",
        "Choose **No authentication** if asked.",
      ],
      docs: "https://docs.devin.ai/desktop/cascade/mcp",
    },
  ];
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ESCAPES[character] ?? character);
}

export function stepHtml(step: string): string {
  return escapeHtml(step)
    .replace(/\*\*(.+?)\*\*/g, '<b class="ui">$1</b>')
    .replace(/`(.+?)`/g, "<code>$1</code>");
}
