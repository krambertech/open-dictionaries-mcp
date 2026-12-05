import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const REQUESTS = {
  "form_majas.json": "/api/form/search/majas",
  "form_laksin.json": "/api/form/search/läksin",
  "form_vist.json": "/api/form/search/vist",
  "word_search_maja_eki.json": "/api/word/search/maja/eki",
  "ws_tee.json": "/api/word/search/tee/eki",
  "ws_vist.json": "/api/word/search/vist/eki",
  "details_maja_eki.json": "/api/word/details/199880/eki",
  "paradigm_maja.json": "/api/paradigm/details/199880",
};

const apiKey = process.env.EKILEX_API_KEY;
if (!apiKey) {
  console.error("Set EKILEX_API_KEY to an Ekilex API key. CONTRIBUTING.md says how to get one.");
  process.exit(1);
}

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "../adapters/sonaveeb/fixtures");
for (const [file, path] of Object.entries(REQUESTS)) {
  const url = `https://ekilex.ee${path.split("/").map(encodeURIComponent).join("/")}`;
  const response = await fetch(url, { headers: { "ekilex-api-key": apiKey } });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  writeFileSync(join(fixtures, file), await response.text());
  console.log(`${file} <- ${path}`);
}
