---
name: Open Dictionaries
description: Open dictionaries as hosted MCP servers. A precise reference tool whose identity lives in one mark and a few exact details.
colors:
  ground: "oklch(98.9% 0.002 85)"
  surface: "oklch(100% 0 0)"
  sunken: "oklch(96.4% 0.004 80)"
  ink: "oklch(23.5% 0.008 60)"
  ink-2: "oklch(39% 0.009 60)"
  ink-3: "oklch(51% 0.01 60)"
  rule: "oklch(91.5% 0.005 80)"
  rule-strong: "oklch(84% 0.007 75)"
  tile: "#24211e"
  ribbon: "#f0b443"
  ribbon-hover: "#e8a62c"
  on-ribbon: "#24211e"
  live: "oklch(52% 0.12 155)"
  sonaveeb: "#2f5bd3"
  jmdict: "#d4462b"
  wikislownik: "#7a4cc0"
  bokmalsordboka: "#0e7c72"
  nynorskordboka: "#3f7a2c"
  lexin: "#1d6fa5"
  cedict: "#b0293f"
  wiktionnaire: "#b4550f"
  wiktionary-de: "#4a5868"
  wikcionario: "#b0306c"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3.6vw, 4rem)"
    fontWeight: 780
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 750
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 750
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title-sm:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 750
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  lede:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 650
    lineHeight: 1.4
  mono:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  code: "4px"
  sm: "6px"
  md: "10px"
  field: "14px"
  mark: "14px"
  lg: "16px"
  pill: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
  "8": "4rem"
  "9": "6rem"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0 1rem"
    height: "2.625rem"
  button-primary:
    backgroundColor: "{colors.ribbon}"
    textColor: "{colors.on-ribbon}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0 1rem"
    height: "2.625rem"
  button-primary-hover:
    backgroundColor: "{colors.ribbon-hover}"
  copy-button-done:
    backgroundColor: "{colors.tile}"
    textColor: "#ffffff"
  copy-button-quiet:
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 0.75rem"
    height: "2.125rem"
  url-field:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.field}"
    padding: "0.25rem 0.25rem 0.25rem 1rem"
  tab:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-2}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0 0.75rem"
    height: "2.5rem"
  tab-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 0.65rem"
    height: "1.75rem"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "2rem"
  nav-link:
    textColor: "{colors.ink-2}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0 0.75rem"
    height: "2.5rem"
  nav-link-hover:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
---

# Design System: Open Dictionaries

Source of truth: `src/styles/global.css` (tokens, base type, `.button`, `.chip`, `.icon`, `.section`, `.ui`) and the scoped styles in `src/components/*.astro`. Change a value there, then update this file.

## Overview

**Creative North Star: "The Bookmarked Reference"**

A precise reference tool, not a themed site. Near-white ground, warm near-black ink, hairline rules, one typeface family. Identity lives in the marks (a rounded tile with an amber bookmark ribbon) and in a few exact details: the notched amber flag that marks a selection, the Copy button that turns into a dark tile with an amber check, the ribbon that dips when you point at a mark.

Pages are lists and plain sections, left-aligned, read top to bottom. The home page's main object is the dictionary list, directly under a two-line headline. Every dictionary page, setup step and home row is built from one catalog (`src/data/catalog.ts`); there is no per-dictionary layout. A dictionary lives at `/<slug>` and its server at `/<slug>/mcp`, where the slug is the dictionary's name in lowercase ASCII (`sonaveeb`, `jmdict`, `wikislownik`), so two dictionaries for one language never collide.

Copy is plain and literal. It states limits as facts and never sells.

**Key Characteristics:**
- Flat, tonal layering, few hairlines; one shadowed object (the Lymi flashcards).
- One accent, amber, reserved for what you can press or what is selected.
- One colour per dictionary, used only on its mark.
- Atkinson Hyperlegible Next for all text, its Mono for URLs and code.
- Motion only where an action happens, and none under reduced motion.

## Colors

A warm, almost colourless neutral scale with one amber accent and one colour per dictionary. Dark scheme (`prefers-color-scheme: dark`) redefines the neutrals and `live`; amber, tile and dictionary colours stay the same.

### Primary
- **Bookmark Amber** (`ribbon`): primary buttons, the selected-state flag, the check in a copied Copy button, the ribbon on every mark, and text selection (45% mix). `ribbon-hover` is the primary button's hover. Text on amber is `on-ribbon`.

### Secondary
- **Tile Ink** (`tile`): the project mark's tile and the background of a Copy button in its copied state, in both schemes. Text on it is white.

### Tertiary
- **Dictionary colours** (`sonaveeb` blue, `jmdict` red, `wikislownik` violet, `bokmalsordboka` teal, `nynorskordboka` green, `lexin` sea blue, `cedict` crimson, `wiktionnaire` burnt orange, `wiktionary-de` slate, `wikcionario` magenta; each carries white text): the fill of that dictionary's mark tile. Nothing else.

### Neutral
- **Ground** (`ground`): page background.
- **Surface** (`surface`): cards, buttons, chips, the URL field and the assistant tabs.
- **Sunken** (`sunken`): the setup guide panel, hover fill for nav links, footer background, code chips, docs code blocks, the home trust icons.
- **Ink / Ink 2 / Ink 3** (`ink`, `ink-2`, `ink-3`): headings and primary text; body and secondary text; captions, numbers, metadata.
- **Rule** (`rule`): every divider line and card or tab border.
- **Rule strong** (`rule-strong`): borders of things you press or type in (buttons, the URL field), hover borders, link underlines, the dashed coming-soon card and the docs blockquote bar. Never a divider.
- **Live** (`live`): the status dot in a "Live" or "Available" chip only.

### Named Rules
**The Pressable Amber Rule.** Amber appears only on things you can press or that are selected, plus the ribbon inside each mark. Never on headings, rules, backgrounds, icons or decorative shapes. The one exception is the Lymi band: a 14% amber tint behind it and the short amber line on its front flashcard, because that band is Lymi's, not the dictionary site's.

**The Own Colour Rule.** A dictionary's colour appears only on its mark. Each dictionary has one colour token in `global.css` named by its slug, which the mark reads as `var(--<slug>)`. [The add-dictionary skill](../../.agents/skills/add-dictionary/SKILL.md) lists every file a new dictionary touches.

## Typography

**Display Font:** Atkinson Hyperlegible Next (with ui-sans-serif, system-ui)
**Body Font:** Atkinson Hyperlegible Next
**Label/Mono Font:** Atkinson Hyperlegible Mono (with ui-monospace, SF Mono, Menlo) for URLs, code, tool names and credit lines
**Japanese and Chinese:** `:lang(ja)` switches to Hiragino Sans / Noto Sans JP / Yu Gothic, `:lang(zh)` to PingFang SC / Noto Sans SC / Microsoft YaHei. Both drop heavy weights to 600.

**Character:** One legibility-first family at heavy weights for headings (750–780) and tight negative tracking; regular weight for reading.

### Hierarchy
- **Display**: home and 404 `h1`, about 17ch wide. Dictionary page `h1` uses clamp(2.5rem, 2rem + 2vw, 3.5rem), docs `h1` clamp(2rem, 1.5rem + 2vw, 2.75rem).
- **Headline**: section `h2` and the flashcard term in the Lymi callout.
- **Title**: dictionary names in the list, docs `h2`, client headings on /docs/connect.
- **Title small**: step `h3`, Lymi callout title, trust terms.
- **Lede**: the sentence under an `h1`, max 40rem, `ink-2`.
- **Body**: everything else, `ink-2` for running text in sections.
- **Body small / Label**: buttons, nav, tables (body-sm); chips, captions, snippet headers, footer fine print (label).

### Named Rules
**The Bold Menu Rule.** A menu or button name inside a setup step is bold body text (`.ui`, weight 650, `ink`, no wrap), written `**Settings**` in `clients.ts`. Not a keycap, not a chip, not code.

## Layout

Single column inside `.wrap`: `min(100% - 2 × gutter, 1120px)`, gutter `clamp(1rem, 0.5rem + 2.5vw, 2.5rem)`. Sections are separated by `space-9` (6rem) top padding; a section head (`h2` plus one line) sits 2rem above its content, max 42rem. Content sections are one column, with two exceptions: the four home trust items sit in two columns (one under 860px), and the Lymi callout splits copy and flashcards (stacked under 760px). Docs use a 13rem sticky sidebar plus a 44rem article (52rem when wide); under 860px the sidebar becomes a horizontal scroller. Dividers are rare and all `rule`. Exactly these exist: the home dictionary list (rows are links), table rows (tools table, docs tables), the FAQ rows (each opens), one rule above the four home trust items so they do not start straight after Setup, and one above the footer's licence lines, which would otherwise run into the links. Everything else is separated by space or a change of fill: no line under the header, above the footer, under a docs title, between assistants on /docs/connect, between example questions or between the Data and credit facts. Nothing is boxed that does not need to be.

Spacing uses the `space-1`…`space-9` scale only.

A grid that holds text or a URL sets `grid-template-columns: minmax(0, 1fr)`. Without it the column grows to its longest unbreakable line, and a long server URL such as `/bokmalsordboka/mcp` pushes the page wider than a phone.

## Elevation & Depth

Flat. Depth comes from tonal layers (`sunken` below `ground` below `surface`) and 1px borders. One shadow exists: the flashcards in the Lymi callout.

### Shadow Vocabulary
- **Card lift** (`box-shadow: 0 1px 2px rgb(36 33 30 / 0.05), 0 14px 30px -18px rgb(36 33 30 / 0.35)`): the flashcards in the Lymi callout only, because they stand for a physical card.

### Named Rules
**The One Lift Rule.** Only the Lymi flashcards cast a shadow. Other cards use a `rule` border on `surface`.

## Shapes

Soft rounded rectangles. Buttons, tabs, nav links and snippets 10px; URL fields and list endpoints 14px (10px + 4px so the inner button nests evenly); cards and callouts 16px; chips and assistant pills fully round. Marks are 64-unit tiles with rx 14. The coming-soon card uses a 1.5px dashed `rule-strong` border.

The selected-state flag is a small notched bookmark: 0.55rem × 0.8rem, `ribbon` fill, `clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)`, pinned to the top edge about 0.6rem from the right.

## Components

### Buttons
- **Default** (`.button`): `surface` fill, `rule-strong` border, 2.625rem tall, weight 650. Hover darkens the border to `ink-3`; press scales to 0.97.
- **Primary** (`.button.primary`): amber fill, no border. Use for the one action on a row or page (Copy URL, Go to the home page).
- **Arrow link** (`.more`): text-only "Set up" link in list rows; `sunken` fill on hover, arrow nudges 3px right.

### Copy Button (signature)
`copy-button.astro`, wired in `src/scripts/site.ts`. Primary variant for server URLs; quiet variant (2.125rem, label size) for snippets and example prompts. On click: the copy icon blurs and fades out while an amber check scales and rotates in on the settle curve; the label slides out and swaps to "Copied"; width animates from old to new (FLIP); the background turns `tile` with white text in both schemes. It resets after 1.8s. The result is announced through the page's `role="status"` region; a failure announces how to copy by hand.

### URL Field
Mono URL plus a Copy button inside a 14px rounded box with a `rule-strong` border. Surface fill. Under 560px the button wraps to full width.

### Tabs (assistant picker)
Bordered 10px buttons with an assistant logo. Selected: `ink` border, `surface` fill, `ink` text, and the amber flag dropping in from above on the settle curve. Arrow keys, Home and End move selection; the choice is kept in `localStorage` and the URL hash. Without JavaScript all panels show stacked.

### Selected State (everywhere)
The notched amber flag at a control's top-right plus an `ink` border or `sunken` fill. Used by setup tabs, the docs sidebar's current page and the /docs/connect dictionary switch. Use it for any new selectable control.

### Chips
Pill, `surface`, `rule` border, label type. A status chip carries a dot: `live` with a soft halo for live/available, `ink-3` with no halo for soon/planned.

### Guide Panel
Under the assistant tabs: a 16px `sunken` block, 1.25rem × 1.5rem padding (1rem on phones), no border. Order: a short note in `ink-2`, numbered steps in `ink`, an optional snippet on `surface`, then one row with the action button and a small docs link. Inline code inside it sits on `surface`. Steps say "the button below". Setup itself is not boxed.

### Dictionary Row
Home list row: mark (52px), name and language with the native name in `lang`, a "Coming soon" chip when the server is not live, and an arrow. The whole row links to the dictionary page. Live dictionaries come first, sorted by the English name of their language; ones coming soon follow. Rows are separated by `rule` hairlines, with one on top. Under the list one small row holds "Missing a dictionary? Suggest one on GitHub" on the left and "Made by Lymi, a flashcard app" on the right; Suggest is also a footer link.

### Home Trust Items
Four items under Setup, in this order: Free, Privacy first, Only what the dictionary publishes, Open source. Each is a 2.25rem `sunken` icon tile, a title-small term and one or two sentences in `ink-2`. No visible heading (a hidden "Sources and privacy" `h2` keeps the outline). One `rule` above them, none between them.

### Marks
- **Project mark**: `tile` square, white headword bar and two sense lines, amber ribbon. Header (30px) and footer (26px).
- **Dictionary mark**: the dictionary's colour tile, its glyph in white, amber ribbon. 72px on its page, 52px in the list, 40px in "Other dictionaries", 22–28px in switches and links.
- **Hero letter**: the dictionary's glyph, huge and in its colour, at 16% opacity in light and 34% in dark, behind the right half of the dictionary page's intro. From 960px it is centred on the intro and fully visible; below that it sits behind the heading and runs off the right edge. Japanese and Chinese glyphs are set smaller, because they fill their em box. It is decoration only: `aria-hidden`, no pointer events, and it never repeats information.
- **Ribbon dip**: on hover of a mark's link, the ribbon moves down 4px on the settle curve.

### Example Questions
A section head with one line ("Ask in your own words…"), then the dictionary's example prompts as a plain list spaced by `space-3`, no lines, max 44rem. No sample answer: the raw entry an assistant reads is not what a person sees, so it confused more than it showed.

### Lymi Callout
The last thing in `main` on home and every dictionary page: a full-width band tinted 14% amber, running straight into the footer (the footer drops its top margin after it). Inside the page width it splits into copy (Lymi lockup, "Save words as flashcards", one paragraph, a default button linking to Lymi's MCP docs) and three fanned flashcards. The front card shows this dictionary's sample word (Sõnaveeb's on home) with reading, a short amber line and meaning. The two back cards show the other dictionaries' words, aligned to their outer edges so the front card never covers them. On hover the cards fan out further and the front one straightens. Under 760px the cards go above the copy. Lymi appears in three places: a "Made by Lymi" line under the home list, the callout at the bottom of home and of every dictionary page, and "Made by Lymi" in the footer.

### Navigation
Header: 4rem bar with no bottom line, project mark and name left, text links right (body-sm, 600, `ink-2`), `sunken` fill on hover, `ink` text for the current section. Footer: `sunken` band with no top line, three columns, then one `rule` above the fine-print licence lines (one credit row per dictionary; the name stacks above its credit under 560px). Docs sidebar: 6px-radius links, current page `sunken` with the amber flag. Docs pager: two bordered cards, previous and next.

## Do's and Don'ts

### Do:
- **Do** use amber only for a pressable control (primary button), a selection (the notched flag), the copied check, and the ribbon in a mark.
- **Do** mark every selected state with the notched amber flag at the control's top-right.
- **Do** write menu names in setup steps as bold `.ui` text.
- **Do** add a dictionary by following [the add-dictionary skill](../../.agents/skills/add-dictionary/SKILL.md).
- **Do** keep motion to the copy-button morph, the tab flag drop on the settle curve (`--ease-settle`), the panel fade only after the user switches tabs, and the 4px ribbon dip on mark hover. Small state feedback already in the build (0.97 press scale, 3px arrow nudge, FAQ plus turning 45°) stays that small.
- **Do** collapse all motion under `prefers-reduced-motion` (global 0.01ms rule).
- **Do** carry `lang` on text in a dictionary's language.
- **Do** state plan limits plainly.
- **Do** run `pnpm og:build` when a dictionary is added. It draws the 1200×630 share images in `public/og`, one per dictionary plus home, with the site's colour tokens and the Atkinson outlines from `public/fonts`.

### Don't:
- **Don't** put amber on headings, rules, backgrounds or decoration.
- **Don't** use a dictionary's colour anywhere but its mark.
- **Don't** mark selection or emphasis with a side bar (an accent stripe on the left or right edge).
- **Don't** add kicker or eyebrow labels above headings.
- **Don't** style menu names or shortcuts as keycaps.
- **Don't** add shadows beyond the Lymi flashcards.
- **Don't** add motion beyond the list above, or animate panels on first load.
- **Don't** use EKI's, EDRDG's or Wikimedia's logos; each dictionary gets its own mark.
- **Don't** write marketing copy, or invent users, numbers or answers.
