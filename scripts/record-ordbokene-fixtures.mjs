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
  "bm/search_absurd.json": search("bm", "absurd"),
  "bm/search_klover.json": search("bm", "kløver"),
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
  "bm/article_99_absurd.json": "/bm/article/99.json",
  "bm/article_30383_klover.json": "/bm/article/30383.json",
  "bm/article_30364_klover.json": "/bm/article/30364.json",
  "bm/article_30382_klover.json": "/bm/article/30382.json",
  "bm/article_30357_klover.json": "/bm/article/30357.json",
  "bm/article_30378_klover.json": "/bm/article/30378.json",
  "nn/concepts.json": "/nn/concepts.json",
  "nn/search_fly.json": search("nn", "fly"),
  "nn/search_for.json": search("nn", "for"),
  "nn/search_flykte.json": search("nn", "flykte"),
  "nn/search_hus.json": search("nn", "hus"),
  "nn/search_husa.json": search("nn", "husa"),
  "nn/search_gjekk.json": search("nn", "gjekk"),
  "nn/search_xyzzyq.json": search("nn", "xyzzyq"),
  "nn/article_31964_hus.json": "/nn/article/31964.json",
  "nn/article_31999_huse.json": "/nn/article/31999.json",
  "nn/article_25045_gjekk.json": "/nn/article/25045.json",
  "nn/article_25046_gjekke.json": "/nn/article/25046.json",
  "nn/article_28005_ga.json": "/nn/article/28005.json",
  "nn/article_19390_fly.json": "/nn/article/19390.json",
  "nn/article_19389_fly.json": "/nn/article/19389.json",
  "nn/article_19380_fly.json": "/nn/article/19380.json",
  "nn/article_19381_fly.json": "/nn/article/19381.json",
  "nn/article_19384_fly.json": "/nn/article/19384.json",
  "nn/article_19385_fly.json": "/nn/article/19385.json",
  "nn/article_19383_fly.json": "/nn/article/19383.json",
  "nn/article_19382_fly.json": "/nn/article/19382.json",
  "nn/article_19386_fly.json": "/nn/article/19386.json",
  "nn/article_19387_fly.json": "/nn/article/19387.json",
  "nn/article_19388_fly.json": "/nn/article/19388.json",
  "nn/article_19985_for.json": "/nn/article/19985.json",
  "nn/article_19987_for.json": "/nn/article/19987.json",
  "nn/article_19988_for.json": "/nn/article/19988.json",
  "nn/article_19989_for.json": "/nn/article/19989.json",
  "nn/article_19991_for.json": "/nn/article/19991.json",
  "nn/article_19990_for.json": "/nn/article/19990.json",
  "nn/article_19992_for.json": "/nn/article/19992.json",
  "nn/article_16596_for.json": "/nn/article/16596.json",
  "nn/article_20176_for.json": "/nn/article/20176.json",
  "nn/article_20177_for.json": "/nn/article/20177.json",
  "nn/article_20178_for.json": "/nn/article/20178.json",
  "nn/article_19436_flykte.json": "/nn/article/19436.json",
};

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "../adapters/ordbokene/fixtures");
for (const [file, path] of Object.entries(REQUESTS)) {
  const response = await fetch(`${ORIGIN}${path}`, { headers: { "user-agent": USER_AGENT } });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  mkdirSync(dirname(join(fixtures, file)), { recursive: true });
  writeFileSync(join(fixtures, file), await response.text());
  console.log(`${file} <- ${path}`);
}
