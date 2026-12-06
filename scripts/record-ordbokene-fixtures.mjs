import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ORIGIN = "https://ord.uib.no";
const USER_AGENT = "open-dictionaries-mcp (https://github.com/krambertech/open-dictionaries-mcp)";

const search = (dictionary, word) =>
  `/api/articles?${new URLSearchParams({ w: word, dict: dictionary, scope: "ei" })}`;

export const REQUESTS = {
  "bm/concepts.json": "/bm/concepts.json",
  "bm/search_hus.json": search("bm", "hus"),
  "bm/search_huset.json": search("bm", "huset"),
  "bm/search_gikk.json": search("bm", "gikk"),
  "bm/search_by.json": search("bm", "by"),
  "bm/search_rulle_opp.json": search("bm", "rulle opp"),
  "bm/search_periodevis.json": search("bm", "periodevis"),
  "bm/search_xyzzyq.json": search("bm", "xyzzyq"),
  "bm/search_finnjolle.json": search("bm", "finnjolle"),
  "bm/search_halvfemte.json": search("bm", "halvfemte"),
  "bm/search_tiamin.json": search("bm", "tiamin"),
  "bm/article_24627_hus.json": "/bm/article/24627.json",
  "bm/article_24650_huse.json": "/bm/article/24650.json",
  "bm/article_21740_ga.json": "/bm/article/21740.json",
  "bm/article_8262_by_1.json": "/bm/article/8262.json",
  "bm/article_8263_by_2.json": "/bm/article/8263.json",
  "bm/article_8264_by_3.json": "/bm/article/8264.json",
  "bm/article_104659_rulle_opp.json": "/bm/article/104659.json",
  "bm/article_124772_periodevis.json": "/bm/article/124772.json",
  "bm/article_14776_finnjolle.json": "/bm/article/14776.json",
  "bm/article_116161_halvfemte.json": "/bm/article/116161.json",
  "bm/article_131713_tiamin.json": "/bm/article/131713.json",
  "nn/concepts.json": "/nn/concepts.json",
  "nn/search_hus.json": search("nn", "hus"),
  "nn/search_husa.json": search("nn", "husa"),
  "nn/search_gjekk.json": search("nn", "gjekk"),
  "nn/search_xyzzyq.json": search("nn", "xyzzyq"),
  "nn/article_31964_hus.json": "/nn/article/31964.json",
  "nn/article_31999_huse.json": "/nn/article/31999.json",
  "nn/article_25045_gjekk.json": "/nn/article/25045.json",
  "nn/article_25046_gjekke.json": "/nn/article/25046.json",
  "nn/article_28005_ga.json": "/nn/article/28005.json",
};

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "../adapters/ordbokene/fixtures");
for (const [file, path] of Object.entries(REQUESTS)) {
  const response = await fetch(`${ORIGIN}${path}`, { headers: { "user-agent": USER_AGENT } });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  mkdirSync(dirname(join(fixtures, file)), { recursive: true });
  writeFileSync(join(fixtures, file), await response.text());
  console.log(`${file} <- ${path}`);
}
