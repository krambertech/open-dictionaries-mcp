import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://dict.lymi.app",
  trailingSlash: "never",
  build: { format: "file" },
  markdown: { syntaxHighlight: false },
  integrations: [sitemap()],
});
