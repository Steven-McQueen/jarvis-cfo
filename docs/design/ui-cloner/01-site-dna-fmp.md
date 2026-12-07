# Site DNA — FMP (https://site.financialmodelingprep.com/)

AUDIT_MODE: high-fidelity
Captured 2026-12-07 at 1280x800 in the built-in browser. Pages: home, /financial-summary/AAPL (stock page), /login. Light and dark themes both seen.
Measured = read from computed styles. Values marked "~" or "approx" were estimated from screenshots. Persistence of the theme was observed across navigations; the storage mechanism is inferred.
Known gaps: no hover capture for every element (one nav item measured), scroll choreography is minimal on this site (no scroll library), full-page screenshots limited to what the pane showed.

---

## 1.1 PAGE ARCHITECTURE (home)

Total viewport sections: 11 inside one framed column (Home_framed, 7659px, 0.8px #d4d4d8 border, padding 0 26.7px)
Section-identification strategy used: top-level divs under the framework root (Next.js pages router; CSS-module class names such as Home_column__HaTbS). Headings used as boundaries.

```
╔════════════════════════════════════════════════════════════════╗
║ HEADER (sticky, top 0, h100)  floating pill, radius 8, bg zinc  ║
╠════════════════════════════════════════════════════════════════╣
║ TICKER TAPE h44  SPY QQQ BTCUSD EURUSD AAPL CLUSD  (CSS slide, 85s linear, loops)
╠════════════════════════════════════════════════════════════════╣
║ S1 HERO  y=100..1544   logo tile + hairline vertical line down  ║
║   H2 64/500 "Build on structured financial data." left          ║
║   right: 20px paragraph + outlined button "Explore the Data"   ║
╠════════════════════════════════════════════════════════════════╣
║ S2 CHALLENGE y=1544  label THE CHALLENGE, H2 32/500, line-art   ║
║   illustration cells separated by 1px grid lines                ║
╠════════════════════════════════════════════════════════════════╣
║ S3 HOW IT WORKS y=1938  rounded tinted panel, H2 32/500 left,   ║
║   paragraph right, embedded DASHBOARD PREVIEW (real UI, sidebar)║
╠════════════════════════════════════════════════════════════════╣
║ S4 COLLECT/STRUCTURE/DELIVER y=2913  3 numbered rows 01/02/03,  ║
║   H3 20/500, paragraph, stat list (70,000+ securities ...)      ║
╠════════════════════════════════════════════════════════════════╣
║ S5 DATASETS y=4197  H2, category tabs (Market Data, Fundamental ║
║   ...), card grid of 28 dataset cards, H3 28/500                ║
╠════════════════════════════════════════════════════════════════╣
║ S6 PURPOSES y=5184  "Look it up. Build with it. Scale it."      ║
║   3 numbered columns (01)(02)(03), H3 20/600                    ║
╠════════════════════════════════════════════════════════════════╣
║ S7 TRUST y=6149  SOC 2, exchange partners                       ║
║ S8 TESTIMONIALS y=6804  3 quotes + media quote                  ║
║ S9 CTA y=7917  "Build on a foundation you can trust."           ║
║ S10 FOOTER y=8182  columns API / FMP / Stock Screener / Legal   ║
╚════════════════════════════════════════════════════════════════╝
```
OVERLAPPING sections: none seen. The hero logo tile and hairline are absolutely positioned (svg sibling, position absolute).

## 1.1b PAGE ARCHITECTURE (stock page, the part most relevant to AlphaStream)

```
┌ floating pill header: logo | Datasets Documentation Pricing | Dashboard [A] language theme-toggle ┐
│ breadcrumb: home / Apple Inc.                                                                    │
│ [logo tile 48px, border] Apple Inc.  32/700              349.46 USD  (22px/600 + 12px unit)      │
│   chip AAPL (bg #27272a r4 12px/500)  NASDAQ                +3.59 (1.03%) green                  │
│ underline tabs: Overview | Profile | Financial Statements | Financial Ratios | Chart | Analysis  │
│                 | News | Corporate Actions | DCF       (active: 16/600, indigo 2px underline)     │
├──────────────────────────────────────────────┬───────────────────────────────────────────────────┤
│ MAIN (~70%)                                  │ RAIL (~28%)                                       │
│ card: title strip "Historical Prices" + From/To date inputs                                      │
│ card: range pills 1D 5D 1M 3M 6M 1Y + bar/line toggle, indigo line chart with gradient fill      │
│ card: About = Ceo Sector Industry Website Exchange row, description, KEY-VALUE list (CIK, ISIN…) │
│ cards: Financial Statement chart, Earnings chart (EPS Consensus legend)                          │
│                                              │ "Latest Apple Inc. News": thumbnail cards + Load More │
└──────────────────────────────────────────────┴───────────────────────────────────────────────────┘
Layout system: two-column grid, gap about 16-24px; at 800px wide it collapses to one column with a hamburger header.
```

## 1.2 DESIGN TOKENS

```
PALETTE (defined as --fmp-* scales, 50 to 950):
  gray    "zinc":    50 #fafafa 100 #f4f4f5 200 #e3e3e6 300 #d4d4d8 400 #9f9fa8 500 #70707b 600 #51515c 700 #3f3f47 800 #27272a 900 #18181b 950 #09090b
  blue    "indigo":  400 #7c85ff 500 #615fff 600 #4f39f5 700 #432dd6 800 #3729ab 950 #1e1a4d   → active tab, primary button, chart line, login panel
  green:             300 #5de9b5 400 #00d492 500 #00bd7c                                         → gains only
  red:               300 #ff9fad 400 #ff637e 500 #ff2157                                         → losses only
  orange:            400 #ff8705 500 #ff6800                                                     → defined, not seen in UI
  Dark theme: page #18181b, card #27272a, input darker, text #fafafa/#dedede, muted #9f9fa8, hairline rgba(255,255,255,0.16)
  Light theme: page #f4f4f5, card white, text #09090b, button ink #09090b (black pill, white text)

TYPOGRAPHY SCALE:
  Role        | Family          | Wt  | Size | Tracking | Line-Height
  Hero H2     | Figtree         | 500 | 64   | normal   | 72
  H2 section  | Figtree         | 500 | 32   | normal   | 48
  Page title  | Figtree         | 700 | 32   | normal   | 48
  Card title  | Figtree         | 600 | 20   | normal   | 24
  Dataset H3  | Figtree         | 500 | 28   | normal   | -
  Body        | Figtree         | 400 | 20 (marketing) / 14-16 (data pages) | normal | 28
  Control     | Figtree         | 500 | 14   | normal   | -
  Label       | Figtree small caps style, uppercase, ~12px, letter-spaced ("HOW FMP WORKS")
  ⚑ DRAMA NOTES: restraint. One family, weights 400/500/600/700 only, large calm headlines against small 12-14px data. No serif, no mono.

SPACING GRID: base 4px; cards pad 12px 16px; tabs 10px 20px; pills 6px 8px; buttons 0 20px (marketing) / 10px 16px (header)
BORDER RADIUS: 4px chips (ticker symbol) | 6px cards, pills, inputs | 8px buttons and header | 9999px only for small badges (Scroll)
SHADOW SYSTEM: none anywhere on cards or buttons
LINES: 0.8px solid, zinc-300 (light) / rgba(255,255,255,0.16) (dark); marketing page is cut into cells by these lines
TEXTURE: none
```

## 1.3 SECTION BLUEPRINTS (key ones)

### SECTION 1: HERO
Height ~1440 incl. top animation | BG: page colour | Content max-width 1360px
```
│        [ logo tile 88px, 1px border, soft glow ]              │
│                     │ (1px vertical hairline, ~120px)         │
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ H2 64/500 two lines          │ paragraph 20/28 muted       │ │
│ │ [Scroll] pill                │ [Explore the Data] outline  │ │
│ └──────────────────────────────────────────────────────────┘ │
Layout: 2-col grid inside a 1px framed box, 285.9px / 830.65px, gap 40px
```
CONTENT MAP: H2 "Build on structured financial data." | Style Hero | Color text-primary; paragraph "Look it up on the site, or pull it through the API - FMP turns scattered financial data into one structured source." ; button "Explore the Data" outline radius 8, 0.8px solid #9f9fa8, text #18181b (light) , hover = bg #fafafa.

### SECTION 3: HOW IT WORKS (product preview)
A tinted rounded panel containing a full-size screenshot of the real dashboard (left sidebar: Dashboard, API Keys, Market Data, Usage & Limits, Change Logs; INTRODUCTION; SETTINGS; BILLING; tiles; API key table; usage progress bar with indigo fill; change log). The product is the marketing.

### SECTION 5: DATASETS
Category tabs (Market Data, Fundamental & Company Data, News & Calendar Data, Advanced Data, Ownership, Other Markets) over a 3-column card grid; each card = H3 28/500, one-sentence description, small category label.

## 1.3b COMPOSITION MAP: Hero
Element count: 4
```
CENTER:   logo tile, ~88px square, 1px border, rounded 12, inner glow/soft light top-left, dark glyph
BELOW:    1px vertical hairline connecting tile to the framed hero box (visual "wire")
AMBIENT:  small bright horizontal highlight where the hairline meets the box top edge
FRAME:    hero text box with 1px border, wider than the line
```
No Lottie, no canvas. Section 2 uses black-and-white line-art SVG icons (overlapping circles with arrow, nested diamonds with arrows) in grid cells.

## 1.4 ANIMATION TIMELINES
```
ANIMATION: Ticker tape        Trigger: page-load, loops   Library: CSS keyframes Home_slide
  t=0ms     track translateX(0)  → translateX(-33.33%) (content is tripled)  DURATION 85000ms EASING linear  LOOP infinite
ANIMATION: Hover/focus colour changes  Trigger: hover   Library: CSS
  transition: background-color .15s, border-color .15s, color .15s (easing default ease)
Everything else is static: no scroll-triggered reveals found (no GSAP, Lenis, Framer).
```

## 1.5 MICRO-INTERACTIONS
```
INTERACTION: Header link / ghost button ("Dashboard")
STATE    | background | color   | transform | box-shadow | other
DEFAULT  | transparent| #9f9fa8 (dark) | none | none | border 0.8px transparent, radius 8
HOVER    | #fafafa (light theme) | #09090b | none | none | cursor pointer
MECHANISM: CSS transition 150ms ease. No movement.

INTERACTION: Range pill (1D 5D 1M ...)
DEFAULT  | transparent | #fafafa 14/400 | radius 6, pad 6px 8px
SELECTED | #f4f4f5 (dark theme) / #09090b (light) | inverted text 14/500 | radius 6 | pad 0 10px
INTERACTION: Underline tab: DEFAULT 14-16/400 zinc, ACTIVE 16/600 + 2px indigo bottom border, pad 10px 20px
INTERACTION: Outline button: border 0.8px #9f9fa8, radius 8, 16/500, hover = tinted fill
```

## 1.6 STATE MACHINES
```
STATE MACHINE: Theme toggle  (header)  Type: Toggle  States: Dark, Light  Persisted across navigation (localStorage). All colours swap via the same variables; no layout change.
STATE MACHINE: Stock tabs  Type: Sequence/routing  Overview → Profile → Financial Statements ... each tab is a route; header + price stay.
STATE MACHINE: Range pills  Type: Toggle group  1D default; selecting reloads chart series, axis labels change (time vs date).
STATE MACHINE: Dataset category tabs (home S5) Type: Toggle group, swaps the card grid.
```

## 1.7 SCROLL CHOREOGRAPHY MAP
```
Scroll % │ Event
0%       │ ticker running, header floating (sticky top 0)
~19%     │ challenge section
~25%     │ dashboard preview enters (static image of real UI)
~41%     │ datasets
No parallax. Sticky: header only. Nav state: header background flips to the theme surface; no scroll-based morph found.
```

## 1.8 TECHNICAL STACK
```
Framework: React on Next.js (pages router), confidence high (chunks/pages/_app, __NEXT_DATA__)
Animation: CSS only
Scroll:    native
UI Lib:    CSS Modules (Stack_stack__NhVQ7 style names), no Tailwind
Other:     Figtree via next/font ("Figtree Fallback" metric-matched), GA + GTM + LinkedIn insight, 99 inline SVGs
Performance (one cold run): stock page TTFB 0.42s, DOMContentLoaded 0.96s, load 4.1s, 67 requests, 1.18MB; home DCL 1.7s, load 3.7s, 132 requests, 1.96MB
```

## 1.9 MOTION PHILOSOPHY + COPY VOICE
```
MOTION PHILOSOPHY:
Functional and nearly absent. The only continuous motion is the price ticker; everything else changes state in 150ms with colour only. Without animation nothing would be lost, which is the point: the site feels like infrastructure.

COPY VOICE PATTERN:
  Tone:          clinical, confident, plain
  Sentence form: short declaratives and triplets
  Key device:    triplet rhythm ("Collect. Structure. Deliver." / "Look it up. Build with it. Scale it.")
  Example pattern: "Not just collected. Structured."
```
