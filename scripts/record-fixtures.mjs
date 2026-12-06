import { writeFile } from "node:fs/promises";
import { join } from "node:path";

export const REQUESTS = {
  "form_majas.json": "/api/form/search/majas",
  "form_laksin.json": "/api/form/search/läksin",
  "form_vist.json": "/api/form/search/vist",
  "form_minema.json": "/api/form/search/minema",
  "word_search_maja_eki.json": "/api/word/search/maja/eki",
  "word_search_minema_eki.json": "/api/word/search/minema/eki",
  "ws_tee.json": "/api/word/search/tee/eki",
  "ws_vist.json": "/api/word/search/vist/eki",
  "details_maja_eki.json": "/api/word/details/199880/eki",
  "details_minema_eki.json": "/api/word/details/202944/eki",
  "details_minema_2_eki.json": "/api/word/details/202945/eki",
  "paradigm_maja.json": "/api/paradigm/details/199880",
  "paradigm_minema.json": "/api/paradigm/details/202944",
};

const FIXTURES = join(import.meta.dirname, "../adapters/sonaveeb/fixtures");

const apiKey = process.env.EKILEX_API_KEY;
if (!apiKey) {
  console.error("Set EKILEX_API_KEY to an Ekilex API key. CONTRIBUTING.md says how to get one.");
  process.exit(1);
}

const only = process.argv.slice(2);
for (const [file, path] of Object.entries(REQUESTS)) {
  if (only.length > 0 && !only.includes(file)) continue;
  const response = await fetch(`https://ekilex.ee${encodeURI(path)}`, {
    headers: { "ekilex-api-key": apiKey, accept: "application/json" },
  });
  if (!response.ok) {
    console.error(`${path} answered ${response.status}`);
    process.exitCode = 1;
    continue;
  }
  await writeFile(join(FIXTURES, file), await response.text());
  console.log(`${file} <- ${path}`);
}
