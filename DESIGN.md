# Design

The design system of the Open Dictionaries website at `dict.lymi.app`. The code is [`apps/worker/src/site/styles.ts`](apps/worker/src/site/styles.ts); this file explains it. [PRODUCT.md](PRODUCT.md) says who the site is for.

## Direction

A reference shelf: calm, exact, and built for many dictionaries. It should look like a serious tool, not a novelty, and not like a Lymi page.

- **Its own system.** The site shares Lymi's calm and plain voice, but none of its tokens, fonts or colors. The only link to Lymi is the "Made by Lymi" credit in the footer.
- **Dictionaries are the subject.** The home page leads with the dictionary tiles and an empty "Yours next?" tile, not a sample word. Every list and page is generated from the catalog in [`catalog.ts`](apps/worker/src/site/catalog.ts).
- **Print reference, quietly.** Serif headings and a dictionary-entry card give the character. Everything else is plain sans text on a strict grid.
- **Setup is a choice, then steps.** A dictionary page asks the reader to copy one URL, then pick their assistant by its logo. The chosen guide shows numbered steps with the app's own button names set as keycaps.

Kateryna set this direction on 2026-12-06: "similar vibe, but not the same design system", a picker "with actual logos and buttons", "supports multiple dictionaries … quite explicit from the beginning", and nothing that "shows the word itself at the top".

## Color

All colors are `oklch` custom properties on `:root`, with a dark set under `prefers-color-scheme: dark`. Neutrals lean cool (hue 262) with very low chroma.

| Token | Use |
|---|---|
| `--paper` | Page background |
| `--surface` | Raised surfaces: plates, inputs, buttons, keycaps |
| `--sunken` | Code, quotes, chips, the footer |
| `--hover` | Hover fill for quiet controls |
| `--rule`, `--rule-strong` | Hairlines, borders, link underlines |
| `--ink`, `--ink-2`, `--ink-3` | Headings and primary text, body text, labels and captions |
| `--on-ink` | Text on an ink fill |
| `--accent`, `--accent-soft` | Link hover, step numbers, feature icons, focus, selection |
| `--good`, `--good-soft` | "Early access" and "Available" chips, the "Copied" message |
| `--ring` | Focus outline |

Rules:

- The primary button is ink, not a color. One per view: "Choose a dictionary" on `/`, "Copy URL" on a dictionary page.
- Color in the page comes from the dictionary tiles and the assistant logos. The interface itself stays ink and paper.
- Status is shown with a chip and an icon, never color alone.
- No gradients and no tinted section backgrounds.

## Type

- **Source Serif 4** (Adobe, SIL Open Font License), weights 400 to 700, self-hosted at `/fonts/` in Latin and Latin Extended subsets. It sets `h1`, `h2`, the brand, dictionary names, the headword, example sentences and the "Things to ask" prompts. Headings are weight 600, tracked −0.015em; the hero −0.02em.
- **System sans** (`--sans`) for body text, labels and controls. It costs nothing to load and renders Estonian, Ukrainian and Russian well.
- **Japanese** uses the system's Mincho through `--jp` on `:lang(ja)`.
- **System mono** (`--mono`) for URLs, tool names and code.
- Body is 16px at line height 1.6. Ledes are 19px in `--ink-2`.
- Uppercase appears only in 12px labels: table headers, footer and docs-nav headings, tracked +0.06em.
- Numbers in steps and senses use tabular figures.

## Layout

- Content is at most 1184px wide with a 32px gutter, 24px under 960px and 20px under 600px.
- Every page section is a 12-column grid. The head (heading and one sentence) takes columns 1 to 4 and the body takes 5 to 12, so every section body starts on the same vertical line. A hairline rule opens each section.
- Sections are 80px apart, 64px under 960px and 56px under 600px.
- The home hero puts the copy in columns 1 to 6 and the tile shelf in 8 to 12.
- Lists inside a section body (dictionaries, steps, prompts, FAQ) use bottom rules only. Their first row starts level with the section heading.
- Under 960px every grid becomes one column. Under 600px the "Dictionaries" nav link and the "GitHub" label hide, and the picker shows two tabs per row.
- Grid columns use `minmax(0, 1fr)` so long URLs and code never widen the page.

## Shape and depth

- Radii: 6px for chips and logo plates, 8px for buttons, 10px for inputs, tabs, code and quotes, 12px for plates, 22% for dictionary tiles.
- Plates have a hairline border and no shadow, in both themes.
- Keycaps (`.ui-steps b`) have a 2px bottom border, so they read as buttons in the app being described.
- No side-stripe borders, no glassmorphism.

## Components

| Component | Class | Notes |
|---|---|---|
| Button | `.button`, `.button.primary` | 44px tall, 40px inside the URL field. Primary is an ink fill. |
| Chip | `.chip`, `.chip.live` | 26px, a 14px icon and a word. |
| Plate | `.plate` | Any raised surface. |
| Section | `.section`, `.section-head`, `.section-body` | The 12-column head and body layout. |
| Tile shelf | `.shelf` | Dictionary tiles with name and language, plus a dashed "Yours next?" tile that links to a suggestion issue. |
| Dictionary row | `.dict-row` | Tile, name, "language · native name · publisher · license", the endpoint URL, any acknowledgement the license asks for, status chip, and "Set up" when the dictionary is live. The last row suggests a dictionary. |
| Server URL field | `.endpoint` | Read-only input with the full URL and a "Copy URL" button. The button is hidden until `/site.js` runs. |
| Setup step | `.setup-step`, `.step-label` | An ink circle with the step number, then the step. |
| Assistant picker | `.picker`, `.picker-tabs`, `.guide` | A tab per assistant with its logo on a white plate. The selected tab gets an ink border and a check badge. Arrow keys, Home and End move between tabs. Without JavaScript the tabs stay hidden and every guide shows with its heading. |
| UI steps | `.ui-steps` | Numbered circles, with each button or menu name as a keycap. |
| Entry | `.entry` | The dictionary-entry card. Its content is a real, shortened `lookup_word` answer. |
| Tool table | `table` in `.table-scroll` | Scrolls sideways on narrow screens instead of squeezing code. |
| FAQ | `.faq details` | A plus icon that turns 45° when open. |
| Docs layout | `.docs`, `.docs-nav`, `.prose` | A sidebar with a left rule and a 72ch column. Previous and next links at the bottom. |

Icons are inline SVG strokes, 1.75 wide with round caps, drawn in [`icons.ts`](apps/worker/src/site/icons.ts). No icon font and no emoji.

## Motion

Only state changes move: hover fills (150ms), the shelf tile lifting 4px on hover, the picker's check badge scaling in (200ms) and the FAQ icon turning (200ms), all on `cubic-bezier(0.2, 0.8, 0.2, 1)`. Nothing animates on load. `prefers-reduced-motion` turns transitions off.

## Icons, logos and share images

- **Dictionary tiles:** a serif lowercase letter typical of the language, white on one solid color. Sõnaveeb is õ in Source Serif 4 on blue `#2457C5`. Bokmålsordboka is å on ochre `#8F5A0B` and Nynorskordboka is ø on teal `#0E7064`. JMdict is あ in Noto Serif JP on vermilion `#C8412B`. Wikisłownik is ł on plum `#6B3FA0`. Lexin is ä on forest green `#3B7A1E`. CC-CEDICT is 字 in Noto Serif JP on raspberry `#A3245C`. Wiktionnaire is ç on indigo `#3F3D9E`, German Wiktionary is ß on slate `#455A64` and Wikcionario is ñ on burnt orange `#B5530F`. A new dictionary gets a new color and its own letter. Never use the source's logo or colors.
- **Project mark:** an `a` on near-black `#16181D` with four dots in language colors. The dots are a motif, not a count of dictionaries. A version without dots is used at 16 and 32 pixels.
- Letters are converted to outlines, so the SVGs need no font. Sources are 64 by 64 SVGs in `apps/worker/site-assets/icons` with a 14.67 unit corner radius.
- **Assistant logos** in `site-assets/clients` come from each vendor's own files: Claude and Claude Code in Anthropic's clay, ChatGPT's mark, the VS Code icon and the Grok Build mark. They appear only on a white plate next to the app's name, to show which app a guide is for, and are never combined into a lockup.
- Share cards are 1200 by 630 PNGs rendered from HTML in `apps/worker/site-assets/og`, in the same type and colors.
- `pnpm site:assets` renders them and regenerates the embedded asset module.

## Accessibility

- Text contrast meets WCAG AA in both themes. `--ink-3` is the lightest color used for text.
- Every page has a skip link, one `h1` and ordered headings.
- Focus shows a 2px `--ring` outline with a 2px offset.
- The picker follows the ARIA tabs pattern: `role="tablist"`, `role="tab"` with `aria-selected` and `aria-controls`, and `role="tabpanel"`.
- Text in Estonian or Japanese carries its `lang` attribute.
- Copy feedback is announced through a `role="status"` line.
