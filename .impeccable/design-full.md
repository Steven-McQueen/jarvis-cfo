---
name: AlphaStream Intelligence
description: A local-first AI research terminal for stocks, in the Monochrome Lab world (2026-12 redesign).
colors:
  lab-black: "oklch(0.165 0.003 230)"
  graphite: "oklch(0.205 0.003 230)"
  graphite-raised: "oklch(0.245 0.003 230)"
  graphite-hover: "oklch(0.285 0.003 230)"
  graphite-card-top: "hsl(200 5% 11.5%)"
  graphite-card-foot: "hsl(200 5% 8.5%)"
  shadcn-card: "hsl(200 5% 10%)"
  ink: "hsl(0 0% 95%)"
  body-ink: "oklch(0.9 0 0)"
  grey: "hsl(0 0% 60%)"
  grey-faint: "oklch(0.56 0 0)"
  cool-silver: "oklch(0.82 0.035 255)"
  white-metal: "hsl(0 0% 96%)"
  metal-hi: "hsl(0 0% 100%)"
  metal-mid: "hsl(0 0% 91%)"
  metal-lo: "hsl(0 0% 81%)"
  metal-ink: "hsl(200 6% 7%)"
  pill-dark: "hsl(0 0% 2%)"
  pill-mid: "hsl(0 0% 16%)"
  pill-light: "hsl(0 0% 29%)"
  glint: "hsl(222 100% 86%)"
  hairline: "oklch(1 0 0 / 0.08)"
  border: "hsl(200 4% 16%)"
  ring: "hsl(0 0% 82%)"
  gain: "hsl(145 70% 50%)"
  loss: "hsl(0 85% 55%)"
  caution: "hsl(42 80% 62%)"
  chart-1-white: "hsl(0 0% 88%)"
  chart-2-sky: "hsl(218 60% 72%)"
  chart-3-sand: "hsl(38 38% 68%)"
  chart-4-slate: "hsl(0 0% 52%)"
  chart-5-lilac: "hsl(265 32% 72%)"
typography:
  display:
    fontFamily: "Inter Variable, Inter, sans-serif"
    fontSize: "80px"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Inter Variable, Inter, sans-serif"
    fontSize: "56px"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.04em"
  accent-serif:
    fontFamily: "Source Serif 4 Variable, Source Serif 4, Georgia, serif"
    fontSize: "1.06em"
    fontWeight: 400
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Inter Variable, Inter, sans-serif"
    fontSize: "24px"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body-lead:
    fontFamily: "Inter Variable, Inter, sans-serif"
    fontSize: "16.5px"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Inter Variable, Inter, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Inter Variable, Inter, sans-serif"
    fontSize: "13.5px"
    fontWeight: 500
    letterSpacing: "-0.01em"
  caption:
    fontFamily: "Inter Variable, Inter, sans-serif"
    fontSize: "11.5px"
    fontWeight: 400
rounded:
  chip: "6px"
  button-md: "6px"
  button-lg: "7px"
  pill: "7px"
  base: "8px"
  dock: "9px"
  panel: "10px"
  card: "14px"
spacing:
  card-inset: "12px"
  grid-gap: "16px"
  gutter: "32px"
  header: "80px"
  section: "128px"
  section-close: "144px"
  container: "1320px"
  container-wide: "1440px"
components:
  button-primary:
    backgroundColor: "{colors.white-metal}"
    textColor: "{colors.metal-ink}"
    rounded: "{rounded.button-md}"
    height: "40px"
    padding: "0 18px"
  button-primary-lg:
    backgroundColor: "{colors.white-metal}"
    textColor: "{colors.metal-ink}"
    rounded: "{rounded.button-lg}"
    height: "46px"
    padding: "0 22px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.button-md}"
    height: "40px"
    padding: "0 18px"
  nav-pill:
    backgroundColor: "{colors.pill-mid}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 16px"
  dock:
    backgroundColor: "{colors.pill-dark}"
    rounded: "{rounded.dock}"
    height: "36px"
    padding: "3px"
  dock-item:
    textColor: "{colors.grey}"
    rounded: "{rounded.button-md}"
    height: "28px"
    padding: "0 11px"
  dock-item-active:
    backgroundColor: "{colors.white-metal}"
    textColor: "{colors.metal-ink}"
    rounded: "{rounded.button-md}"
    height: "28px"
    padding: "0 11px"
  card-graphite:
    backgroundColor: "{colors.graphite-card-top}"
    rounded: "{rounded.card}"
    padding: "12px"
  panel-graphite:
    backgroundColor: "{colors.graphite-card-foot}"
    rounded: "{rounded.panel}"
  status-chip:
    backgroundColor: "{colors.shadcn-card}"
    textColor: "{colors.grey}"
    rounded: "{rounded.chip}"
    height: "24px"
    padding: "0 8px"
  tag-sky:
    textColor: "{colors.chart-2-sky}"
    rounded: "{rounded.chip}"
---

# Design System: AlphaStream Intelligence

## Overview

**Creative North Star: "The Monochrome Lab"**

A quiet black-and-white laboratory for stock research. The market's data is drawn as one moving white particle wave; the agent's work is shown as plain white line drawings on graphite. The UI itself has no hue: black ground, white ink, greys, and polished white metal for the one thing to do next. Colour appears only in data.

The world is tweaked from two free MotionSites templates: Vesper (agent-wave) gives the hero wave, the white metal buttons and the liquid-metal pills; Agentlab (atlas-lab) gives the graphite cards with a hairline edge and a soft top-left light, and the line diagrams that draw once. Everything is local: fonts are self-hosted through Fontsource, the wave is rendered live with OGL (no video, no CDN media), and there is a CSS fallback without WebGL.

Two densities share the palette. Persuade surfaces (welcome, splash, sign-in) are spacious and large-type; Operate surfaces (the app shell and pages) are a dense working terminal that borrows the type, palette and one move, the liquid-metal page dock.

**Key Characteristics:**
- Black ground, white ink, greys at 55 to 72 percent lightness; no brand hue.
- One solid white metal action per view; everything else is frosted ghost glass, liquid-metal pills or plain grey text.
- Inter for everything, with one grey Source Serif 4 italic phrase as the single accent.
- Graphite cards: a vertical gradient, a 6 percent white hairline, a soft light in the top-left corner.
- Green and red mean gain and loss, nothing else; chart series are white, sky, sand, slate, lilac.
- Motion is settled and one-way: masked line rises, soft fades, strokes drawing once, the dock's spring lift.

## Colors

A monochrome instrument: near-black graphite surfaces, white and grey ink, a cool silver for marks, and colour held back for data.

### Primary
- **White Metal** (`white-metal`, with the `metal-hi` to `metal-mid` to `metal-lo` gradient): the primary action. Drawn as a top-to-bottom gradient (100, 91, 81 percent lightness) with dark `metal-ink` text. Also the current page chip in the dock and the logo colour (`--brand`).

### Secondary
- **Cool Silver** (`cool-silver`): author names, section marks and chat links. A faint blue-grey, never used as a fill.
- **Glint** (`glint`): a cool tint mixed at 8 percent into the ghost button's glass. Not used as a glow.

### Neutral
- **Lab Black** (`lab-black`, #0F1112): the page ground everywhere.
- **Graphite** (`graphite`), **Graphite Raised** (`graphite-raised`), **Graphite Hover** (`graphite-hover`): stepped surface layers in 0.04 lightness steps at hue 230, chroma 0.003.
- **Graphite Card Top / Foot** (`graphite-card-top`, `graphite-card-foot`, #1B1D1E to #141617): the gradient inside graphite cards; the foot also tints diagram panels.
- **Liquid-Metal Pill** (`pill-dark`, `pill-mid`, `pill-light`): the 105-degree dark-to-grey gradient of navigation pills; `pill-dark` at 72 percent is the dock's track.
- **Ink** (`ink`, 95 percent) for headings and active text; **Body Ink** (`body-ink`) for body copy on the old `--text-primary` path.
- **Grey** (`grey`, `--muted-foreground`, 60 percent): secondary text, the second half of every two-tone heading, and the serif accent phrase. **Grey Faint** (`grey-faint`) for tertiary notes.
- **Hairline** (`hairline`, white at 8 percent; cards use 6 percent, panels' grid 3.5 percent): every border and divider. `border` is the solid equivalent for shadcn components.
- **Ring** (`ring`, 82 percent grey): focus outlines.

### Data colours
- **Gain** (`gain`) and **Loss** (`loss`): price changes, P&L, market-open and regime dots, heatmaps. Nothing else.
- **Caution** (`caution`): warnings and the "caution" tag tone.
- **Chart series** (`chart-1-white`, `chart-2-sky`, `chart-3-sand`, `chart-4-slate`, `chart-5-lilac`): chart series and category tags, in that order. Tags use the tone at 12 to 15 percent fill, full-strength text, and a 30 percent border (`modules/finance/ui/src/lib/tagTones.ts`); portfolio strategies keep one tone each in tables and charts.

### Named Rules
**The No-Hue Rule.** The interface has no colour of its own. White is the action colour; every hue on screen is data.

**The Gain-and-Loss Rule.** Green and red mean up and down. They are never an accent, a category, a chart series, a brand mark or a button.

**The Token Rule.** Every colour comes from `modules/finance/ui/src/index.css` (mapped through `tailwind.config.ts`, and into the OpenJarvis shell by `platform/openjarvis/frontend/src/styles/jarvis-cfo-theme.css`). Nothing is hardcoded in components.

### Exceptions
- **Stock detail sheet (frozen).** Elements under `[data-surface="stocksheet"]` keep the pre-redesign warm palette: warm graphite at hue 70, green as primary and ring, a 12px radius, and green and red as chart-1 and chart-2. The user froze this surface on 2026-12-13. It is a scoped exception, not part of the system; never copy its values to other surfaces.
- **Light mode.** The `.light` block is a fallback, not the primary theme: white paper, black ink, a black metal button, and darker chart tones. Keep it in step when tokens change, but design for dark first.
- **Older components.** The `--accent-cyan/blue/purple` and `--accent-gold` tokens remain only for components that predate the redesign. New work uses the chart tones.

## Typography

**Display Font:** Inter Variable (with Inter, sans-serif), self-hosted
**Accent Font:** Source Serif 4 Variable, optical-size axis, italic (with Georgia, serif), self-hosted

**Character:** Tight, medium-weight Inter carries every headline and label; a single grey Source Serif italic phrase gives the line a human hand. Both fonts are a brand commitment.

### Hierarchy
- **Display** (500, 52px mobile, 80px desktop, 96px wide frame; line-height 1.1; -0.045em): the hero headline only, max 16ch, two lines.
- **Headline** (500, 40px mobile, 56px desktop, 64px wide frame; 1.08; -0.04em): section headings and sign-in headings (40px). Two-tone: the lead in ink, the follow-on phrase in grey.
- **Accent serif** (400 italic, 1.06em of its heading, -0.02em, grey): the one accent phrase inside a heading. Splash subtitle uses it alone at 18 to 24px.
- **Title** (500, 24px, -0.02em; 20px for half-width cards): bento card titles.
- **Body lead** (400, 16.5px, 18px on the wide frame, line-height 1.625, max 50 to 52ch, grey): the sentence under a headline.
- **Body** (400, 15px, 1.625, max 44 to 62ch, grey): card text, FAQ answers, sign-in intro. FAQ questions at 16px.
- **Label** (500, 13.5px buttons and links, 12.5 to 13px dock items, -0.01 to -0.02em, sentence case): every control and nav label.
- **Caption** (400, 11.5 to 12.5px, grey): chips, status lines, footnotes. Numbers use `tabular-nums`.

### Named Rules
**The One Serif Phrase Rule.** The grey Source Serif italic phrase appears at most once per surface (hero, splash, sign-in panel). On the long welcome page the closing heading may echo it once; every section heading in between stays two-tone Inter.

**The Sentence-Case Rule.** Labels are sentence-case Inter. No uppercase tracking, no eyebrow labels above headings, no monospace labels; monospace is for code and tickers only.

## Layout

- **Container:** 1320px, 1440px from a 1760px viewport, centred, 32px side gutters.
- **Rhythm:** sections at 128px vertical padding, the closing section at 144px; headings sit 64px above their content; card grids use 16px gaps.
- **Welcome hero:** full viewport (min 760px on desktop), the wave across the upper two thirds, a bottom gradient from the ground, copy bottom-centred, then a three-column facts row divided by 10 percent hairlines.
- **Header:** 80px, a three-column grid: logo left, nav pills centred, action right.
- **Bento:** two columns; wide cards span both with a 7:5 diagram-to-text split; diagram panels hold fixed aspect ratios (56:30, 44:24).
- **Sign-in:** 5:6 split, form left (max 380px), the wave panel right with a hairline divider; the panel hides below `lg`.
- **App shell:** a 48px top bar (status chips, inline ticker, tools) over a 56px page bar holding the dock. Dense, hairline-divided.
- **The 65 Percent Frame.** The app usually runs inside the OpenJarvis shell at 65 percent scale in a frame about 1900 CSS px wide. At `min-width: 1760px`, type and containers step up (display 96px, headline 64px, lead 18px, container 1440px) and the app dock shows icons and 13px labels.

## Elevation & Depth

Depth comes from tone and light, not lift. Surfaces are flat layers of graphite; a card reads as raised because of its vertical gradient, a soft radial light in its top-left corner (white at 7.5 percent) and a hairline edge. Cards never cast drop shadows. Metal has a physical finish instead: an inset top highlight and a tight 1 to 2px shadow.

### Shadow Vocabulary
- **Metal rest** (`box-shadow: inset 0 1px hsl(var(--metal-hi) / 0.9), 0 1px 2px hsl(var(--shadow-deep) / 0.4)`): solid metal buttons.
- **Metal hover** (`box-shadow: inset 0 1px hsl(var(--metal-hi)), 0 2px 6px hsl(var(--shadow-deep) / 0.45)`).
- **Pill bevel** (`box-shadow: inset 0 1px hsl(var(--hairline) / 0.18), inset 0 -1px hsl(var(--shadow-deep) / 0.5), 0 1px 2px hsl(var(--shadow-deep) / 0.5)`): liquid-metal pills.
- **Overlay** (`box-shadow: 0 16px 40px oklch(0 0 0 / 0.45)`): menus and popovers that float over content.
- **Frost** (`backdrop-filter: blur(16px)`): ghost buttons and the dock track.

### Named Rules
**The Light-Not-Glow Rule.** Light lives inside surfaces (the card's top-left light, the shine that crosses metal on hover). No zero-offset glows, no coloured halos.

## Shapes

Small, calm radii that grow with the size of the object: 6px chips and buttons, 7px large buttons and pills, 9px dock track, 10px diagram panels, 14px cards. Borders are always 1px hairlines. Diagram panels clip their content and carry a 24px grid of 3.5 percent white lines. The logo is a hexagon mark; the splash wordmark assembles letter by letter.

## Components

### Buttons
Polished and few. Two finishes (`MetalButton`), both with a narrow light band that crosses on hover.
- **Shape:** 6px at 40px tall (md), 7px at 46px tall (lg).
- **Solid (primary):** white metal gradient, dark ink, 500 weight, -0.02em. Used for the one main action of a view; the header may repeat that same action.
- **Ghost (secondary):** frosted dark glass (white 10 percent to black 50 percent to glint 8 percent at 135 degrees), a 40 percent brushed-metal edge, 16px blur. Sits beside the solid button.
- **Hover / Focus / Active:** the shine sweeps across in 0.6s; the solid shadow deepens; ghost edge brightens. Focus is a 2px ring outline at 3px offset. Active nudges down 1px. Disabled at 50 percent.
- **Text links:** grey 13.5px, ink on hover, colour-only.

### Navigation
- **Section pills (welcome header):** one liquid-metal pill per page section, 36px tall, 7px radius, 13px label, with the hover shine.
- **Orbit dock (app page bar):** a dark frosted track (pill-dark at 72 percent, hairline edge, 9px radius) with 28px items; the current page is the white metal chip. Items lift on a spring as the pointer nears (proximity 122, spring 0.10, damping 0.50, width growth 11, height growth 12, drop 3.5). Compact in the app bar (12px labels, no icons); icons and 13px labels from 1760px.
- **Top bar:** 48px, hairline bottom, ground at 95 percent with backdrop blur; brand mark in a 28px bordered tile; status chips; icon buttons 28px, `hover:bg-accent`.

### Chips and tags
- **Status chip:** 24px, 6px radius, hairline border, card at 60 percent, 11.5px grey text with a 6px dot coloured by gain, loss, caution or grey.
- **Category tag:** chart tone at 12 to 15 percent fill, tone text, 30 percent tone border. Never green or red.

### Cards / Containers
- **Graphite card:** 14px radius, hairline edge at 6 percent (12 percent on hover), top-left light over the graphite gradient, 12px inset around its panel, no shadow.
- **Graphite panel:** the diagram well inside a card: 10px radius, graphite foot at 70 percent, a 24px fine grid.
- **Lists in cards:** hairline-ruled rows at 7 percent, 14px text; numbered only when a sequence, numbers in grey tabular figures.

### Inputs / Fields
- **Search:** 32px, 9px radius, hairline border, card at 70 percent, a 14px search icon; expands to 192px on focus, border to ink at 40 percent.
- **Chat composer:** 16px radius on the raised graphite, hairline border that brightens to 20 percent on focus.
- **Labels** above fields: 13px grey, normal weight.

### Accordion (Questions)
Hairline-ruled rows, 16px questions in ink at 90 percent, a plus icon that rotates 45 degrees when open (300ms), answers at 15px grey, max 62ch.

### Particle Wave (signature)
A ribbon of white particles with loose dust, drawn live in WebGL (OGL). It sweeps across the upper two thirds of the hero, twists slowly, leans toward the pointer and re-forms when the pointer leaves. It pauses off screen and in hidden tabs, draws one still frame for reduced motion, and falls back to a soft radial band of light without WebGL. Reused, at lower density, on the sign-in panel.

### Line diagrams (signature)
White strokes on a graphite panel, drawn once with `stroke-dashoffset` as the card enters view (1.6s, staggered per stroke); labels and dots fade in after (0.8s). Secondary strokes at 18 to 20 percent opacity. `DataStrata` adds an isometric stack of planes that breathe apart and together.

### Motion
- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` for every entrance and the shine.
- **Masked line rise:** each headline line rises out of a mask in 1.05s, lines staggered 0.12s.
- **Soft fade:** copy and buttons fade up 10px in 0.9s; scroll reveals fade up 14px in 0.9s, staggered 90ms.
- **Strokes drawing once:** see line diagrams. Nothing loops except the wave, the ticker tape and loading pulses.
- **Spring lift:** the dock only (tuning above).
- **Splash:** the wordmark assembles; the serif subtitle and a 1px progress line fade in over 700ms; click or key skips.
- **Reduced motion:** every piece shows its settled state (lines in place, strokes drawn, reveals visible, the wave as a still frame).

## Do's and Don'ts

### Do:
- **Do** give each view exactly one solid white metal action; pair it with a ghost button, never a second solid one.
- **Do** write headings as two-tone Inter (ink lead, grey follow-on) and spend the grey Source Serif italic phrase at most once per surface.
- **Do** use the chart tones in order (white, sky, sand, slate, lilac) for series and categories.
- **Do** build cards from the graphite gradient, 6 percent hairline and top-left light; show the agent's work as white line drawings.
- **Do** keep every colour and font a token from `index.css`, and self-host every font and asset.
- **Do** step type and containers up at `min-width: 1760px` for the 65 percent shell frame.
- **Do** show the settled state under `prefers-reduced-motion`.

### Don't:
- **Don't** use green or red for anything but gains and losses: not an accent, button, tag, chart series or brand mark.
- **Don't** add eyebrow or kicker labels above headings, leading colour bars on labels, uppercase tracked labels or monospace labels.
- **Don't** use zero-offset glows, coloured halos or drop shadows on cards.
- **Don't** make anything bounce; motion rises, fades or draws once.
- **Don't** load fonts, scripts, video or images from a CDN.
- **Don't** copy the stock sheet's scoped palette (`[data-surface="stocksheet"]`) to any other surface.
