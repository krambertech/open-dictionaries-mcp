---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/[slug].astro","src/pages/docs/[...slug].astro"]
---

# Surface: Open Dictionaries website (home, dictionary pages, docs)

Scope: `/` (Persuade), `/<slug>` dictionary pages (Persuade, with an Operate setup block), `/docs/*` (Read).
Audience: language learners who use Claude or ChatGPT; developers second. Job: pick a dictionary, copy its URL, add it to their assistant. Proof: real `lookup_word` answers and credit lines. Constraints: no invented claims; Lymi callout on home and every dictionary page; credit per source.

Kateryna's steer on the roll (2026-12-06): all four sketched worlds read as a gimmick. Closest was Wayfinding; she loves the bookcloth card's logo (dark tile, amber bookmark ribbon, headword bar, two sense lines). Earlier brief: distinct design language that is not gimmicky or over the top with a theme; clean, intentional, delightful in the right places (copy button transforms, provider switching); plain copy.

## Direction contract

THESIS: The site is a precise reference tool whose identity lives in one mark and a handful of exact details, not in a theme. It refuses both the developer-tool landing (hero + JSON block) and any costume (signs, shelves, paper).

OWN-WORLD: Near-white neutral ground, warm near-black ink matching the mark's tile, hairline rules. Amber is the ribbon colour and marks only things you can press or what is selected. Each dictionary owns one colour, used for its mark and nowhere else. Atkinson Hyperlegible Next for all text, its Mono for URLs and code. Marks: rounded tiles with the amber ribbon as the family signature.

STORY: A visitor sees that their assistant can read a real dictionary, finds their language in the list, copies its URL in place or opens its page, picks their assistant and follows three or four steps with links that open the right settings.

FIRST VIEWPORT: Left-aligned headline (two lines, ~64px) and one sentence; directly below, the dictionary list as the page's main object: mark, name, language and native name, server URL, Copy URL button in each live row. A quiet Lymi line under the list.

FORM: Wayfinding, softened at Kateryna's steer (position 4 of the grounded list), carrying its list-as-action and action-only accent, with the bookcloth card's mark. seed:835a5e80d2b69405. Signature interaction: the Copy URL button morphs (icon to check, label to "Copied", width eases) and the provider switcher's ribbon slides to the chosen assistant while steps cross-fade; motion is damped, never snapped, and off under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
