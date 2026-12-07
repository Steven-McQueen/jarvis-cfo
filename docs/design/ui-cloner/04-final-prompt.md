# Final Prompt (Phase 4 verified): AlphaStream home in the feel of the FMP home page

Phase 4 check, 2026-12-07 (high-fidelity mode):
- Aesthetic identity named: yes. Design system with semantic names and hex: yes. Every section has a poetic component name: yes (Hairline Frame, Tape, Wire Hero, Challenge Grid, Product Panel, Numbered Ledger, Dataset Atlas, Three Doors, Trust Strip, Closing Frame).
- Wireframe per section: yes. Property diff table for buttons: yes. State machines: theme toggle and dataset tabs. Animation timeline with t=Xms: the Tape (only animation on the reference; FMP has no scroll-triggered motion, so none is invented).
- Easing/timing present: Tape 85000ms linear; hovers 150ms ease. Technical requirements and execution directive present.
- Generic phrase scan: no "smooth", "nice", "premium" left. Patches applied during the check: added the FOCUS row to the button table and reduced-motion handling for the Tape.
- Gaps accepted: FMP's Lottie-free line-art illustrations are not copied (no illustrations in AlphaStream); hover states of cards were measured on one nav item only.

---

# Replication Prompt: AlphaStream Intelligence home, in the feel of the FMP home page

Reference: https://site.financialmodelingprep.com/ (Site DNA: 01-site-dna-fmp.md). Brand answers: 02-brand-interview.md, amended 2026-12-07: the target is the FMP HOME page and its feel (hairline-framed dark layout), applied to the AlphaStream welcome page and as the framing language of the app. Copy the structure and feel, never FMP's logo, text, Figtree font or illustrations.

---

## 1. ROLE + AESTHETIC IDENTITY

**Role:** Act as a World-Class Senior Creative Technologist and Lead Frontend Engineer.

**Aesthetic Identity:** Quiet infrastructure, framed in hairlines.

## 2. CORE DESIGN SYSTEM

### Palette (role mapping from FMP; hex adapted)

| Semantic Name | Descriptive Word | Hex | Usage (FMP role it replaces) |
|---|---|---|---|
| Background | Graphite | #18181b (zinc-900) | page (FMP #18181b) |
| Surface | Slate card | #27272a (zinc-800) | tinted panels, cards, input chips (FMP #27272a) |
| Hairline | Thread | rgba(255,255,255,0.16) dark, #d4d4d8 light | every frame and cell divider (FMP 0.8px rgba(255,255,255,.16)) |
| Text | Chalk | #fafafa / #dedede | headings, body (FMP) |
| Muted | Ash | #9f9fa8 | labels, secondary copy, outline button border (FMP) |
| Accent | Indigo | #615fff dark, #4f39f5 light | primary button, active tab, chart line (FMP accent; already --primary in index.css) |
| Gain | Mint | hsl(var(--positive)) | price changes only |
| Loss | Coral | hsl(var(--negative)) | price changes only |
| Brand | Logo green | hsl(var(--brand)) | hexagon mark only |
Light theme: page #f4f4f5, panels #ffffff, ink #09090b (primary button is ink with white text, as FMP light).

### Typography (FMP scale, AlphaStream families)

| Role | Family | Weight | Size | Line-Height | Notes |
|---|---|---|---|---|---|
| Hero | Source Serif 4 Variable | 500 | 64px | 72px | page-level headings stay serif (project rule) |
| H2 section | Source Serif 4 Variable | 500 | 32px | 48px | |
| Card title | Inter Variable | 600 | 20px | 24px | |
| Body | Inter Variable | 400 | 20px marketing / 14-16px data | 28px | |
| Control | Inter Variable | 500 | 14px | 20px | |
| Label | Inter Variable | 500 | 12px | 16px | UPPERCASE, letter-spacing 2px (FMP "HOW FMP WORKS") |
| Mono/Data | tabular-nums on Inter | 400-500 | 12-14px | | numbers |

**Drama ratio (from Site DNA):** 64px calm headline against 12-14px data; weights stay between 400 and 600; no decoration. Source Serif for H1/H2 is the one deliberate departure from FMP, kept because Andreas wants Inter + Source Serif.

### Texture System
- Noise: none.
- Radius scale: 4px chips | 6px pills and inputs | 8px buttons and cards | 12px tinted panels | 9999px badges only.
- Shadows: none. Depth comes from hairlines and surface tone.
- Lines: 0.8px solid hairline; the page is cut into cells by these lines.

## 3. COMPONENT ARCHITECTURE

### "The Hairline Frame" (page container)
```
┌──────────────────────────────────────────────────────────────────────┐  frame: 1px hairline, max-width 1360px, side padding 26.7px
│ HEADER (sticky top 0, h100): pill, radius 8, surface bg              │
│   logo | Product  Docs  Pricing(optional) | [Open app] [theme toggle]│
├──────────────────────────────────────────────────────────────────────┤
│ TICKER TAPE h44: SPY QQQ BTC EURUSD AAPL ... live from /api         │
├──────────────────────────────────────────────────────────────────────┤
│ ... sections ...                                                     │
└──────────────────────────────────────────────────────────────────────┘
Layout system: single column; sections separated by full-width 1px hairlines; vertical section padding 93px (133px for the dataset block).
```

### "The Tape" (ticker tape)
```
ANIMATION: Ticker tape   Trigger: page-load, loops   Library: CSS keyframes
  t=0ms   track translateX(0) → translateX(-33.333%) (items tripled)
  DURATION 85000ms  EASING linear  LOOP infinite  RESET seamless
Symbol 14px/500, price 14px/400, change coloured gain/loss with ▲▼ glyph. Pause on hover.
```

### "The Wire Hero"
```
│        [ hexagon mark tile 88px, 1px hairline border, radius 12 ]     │
│                    │  1px vertical hairline ~120px                     │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ H1 64/500 serif, 2 lines          │ paragraph 20/28 muted          │ │
│ │ "Research that keeps itself      │ "An AI agent builds your stock │ │
│ │  up to date."                    │  reports locally ..."          │ │
│ │ [Scroll] pill                     │ [Start a report] primary       │ │
│ │                                   │ [Explore the data] outline     │ │
│ └──────────────────────────────────────────────────────────────────┘ │
Layout: CSS Grid, columns 285.9px / 830.65px at 1280, gap 40px, framed by 1px hairline, padding 42.7px 26.7px 93.3px
```
Buttons: primary = indigo bg, white text, radius 8, padding 0 20px, h40, 16/500. Outline = transparent, 0.8px solid #9f9fa8, text #fafafa. Hover: background tint (rgba(255,255,255,.06)) with transition background-color .15s, border-color .15s, color .15s (ease). No transform, no shadow.

| STATE | background | color | transform | box-shadow | other |
|---|---|---|---|---|---|
| Primary DEFAULT | #615fff | #ffffff | none | none | radius 8 |
| Primary HOVER | #7c85ff | #ffffff | none | none | 150ms ease |
| Outline DEFAULT | transparent | #fafafa | none | none | border 0.8px #9f9fa8 |
| Outline HOVER | rgba(255,255,255,.06) | #fafafa | none | none | 150ms ease |
| FOCUS | | | | 0 0 0 2px #615fff | |

### "The Challenge Grid" (problem)
Two-column grid 605.9px / 605.9px, padding 93px 0; left cell holds line-art icon cells separated by 1px lines, right cell label "THE PROBLEM" + H2 32/500 + one muted sentence. AlphaStream copy: "Financial research lives in a dozen tabs." / "Prices, filings, notes and AI chats, spread across tools that never agree."

### "The Product Panel" (how it works)
```
│ ┌ panel: bg #27272a, radius 12, padding 21.3px, gap 26.7px ───────────┐ │
│ │ LABEL "HOW IT WORKS"                                                │ │
│ │ H2 32/500 (left)  "A report that writes itself."   | paragraph (right, muted)
│ │ ┌ real product screenshot of the Workspace report, radius 8, 1px hairline ┐
```
The panel shows a screenshot of the actual app, as FMP shows its real dashboard.

### "The Numbered Ledger" (collect, structure, deliver)
Grid 285.9px / 830.65px gap 40px, padding 93px 26.7px. Left: label + H2 "Plan. Build. Refresh." + [View docs]. Right: three rows "01 / 02 / 03", each H3 20/500, paragraph 16/24 muted, and a stat list (e.g. "Local models via Ollama", "FMP, Finnhub, FRED data", "Reports that refresh themselves"). Rows divided by 1px hairlines.

### "The Dataset Atlas"
Label + H2 "Everything your agent can read" + category tabs (Market Data, Fundamentals, News and Calendar, Ownership, Macro) as underline tabs; below, a 3-column card grid, each card: H3 28/500, one sentence, small category label, 1px hairline border, radius 8, padding 24px. Tab state: ACTIVE 16/600 with 2px indigo bottom border, pad 10px 20px; INACTIVE 14/400 muted.

### "The Three Doors" (purposes)
Heading "Look it up. Ask it. Let it run." with three numbered columns "(01) (02) (03)", H3 20/600, paragraph 16/24, padding 93px 26.7px, gap 26.7px.

### "The Trust Strip"
Heading 20/500 "Local first. Your data stays on your machine." with 4 cells: Local models, Keys stay on disk, Open source, No account.

### "The Closing Frame"
Framed box 0.8px #3f3f47, padding 26.7px, H2 "Build on a foundation you can trust." + [Start a report] primary. Footer columns 14/600 headings (Product, Docs, Data, Legal), muted links.

## 4. STATE MACHINES
```
STATE MACHINE: Theme toggle   Location: header   Type: Toggle
  State A: dark (default)  State B: light
  A→B: trigger click; every colour swaps through CSS variables (.light class on <html>), no layout change; persisted in localStorage key alphastream.theme
STATE MACHINE: Dataset tabs   Location: Atlas   Type: Toggle group; initial Market Data; click swaps the card grid in place, no animation
```

## 5. SCROLL
```
Scroll % │ Event
0%       │ tape running, header sticky
no scroll-triggered animation (FMP has none)
SCROLL BEHAVIORS: sticky header only; nav state: none beyond sticky.
```

## 6. TECHNICAL REQUIREMENTS
```
TECHNICAL REQUIREMENTS
  Stack:                React 18 + Vite + Tailwind 3 + existing shadcn components, page at /welcome in modules/finance/ui
  Animation:            CSS only (keyframes for the tape, transitions for hover)
  Scroll:               native
  Animation Lifecycle:  CSS only; tape paused via animation-play-state on hover; respect prefers-reduced-motion (stop the tape)
  Scroll Trigger Setup: none
  Hover Implementation: CSS transition background-color .15s ease, border-color .15s ease, color .15s ease; no transforms
  Custom Cursor:        N/A
  Font Loading:         @fontsource-variable/inter and @fontsource-variable/source-serif-4 bundled (done in PR 26)
  Image Sources:        real screenshots of the running app, saved in src/assets; no stock images
```

*Do not decorate the frame; let the hairlines and the numbers do the talking.*
