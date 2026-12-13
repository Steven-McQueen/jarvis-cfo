# Site DNA — Perplexity Finance (https://www.perplexity.ai/finance, and /finance/TSLA)

AUDIT_MODE: high-fidelity (partial, see gaps)
Captured 2026-12-07 at 1440x900 in the built-in browser, signed in as Andreas (Norwegian UI). Values are computed styles unless marked "~". Personal watchlist contents are not recorded here.
Known gaps: no hover capture, no animation timeline beyond what CSS exposes, only the home and one stock page were opened, scroll choreography is an app-shell scroll (document height 900, content scrolls inside a container).
Note: the page footer says its financial data is "provided by Financial Modeling Prep", so this is FMP data in a different shell. Useful for AlphaStream because it uses the same data source.

## 1.1 PAGE ARCHITECTURE

App shell, not a document: left sidebar 280px | top bar | content area with centred max-width column + right rail 300px | floating composer pinned bottom.
```
┌ SIDEBAR 280 ─┬ TOP BAR h~44: breadcrumb "Perplexity Finance / TSLA" | ticker search (centre, pill, 'Søk etter aksjer…') | Computer for Finance | Price alerts | Share | menu ┐
│ + New thread │ ┌ MAIN COLUMN x321..1075 (~754px) ───────────────────┬ RAIL x1098 w300 ─────────────┐
│ Automations  │ │ Home: market tabs (Amerikanske markeder ▾ | Krypto │ Watchlist card (5 rows, price│
│ Artifacts    │ │  | Inntjening | Prediksjoner | Screener | Politikere│  + change chip, pager 1/3)  │
│ Apps  More   │ │  | Overvåkningsliste | Appgalleri) underline tabs   │ Prediction markets card      │
│ Team card    │ │ "Toppaktiva": 4 index cards w/ sparkline            │ Winners | Losers | Active    │
│ Projects     │ │ "Markedssammendrag": accordion of 6 headlines       │ Sectors list with change chip│
│ Threads      │ │ S&P 500 heatmap (treemap, red/green)                │ Popular crypto, Bonds        │
│ account      │ │ "Oppdag": news cards carousel with big photos       │                              │
│              │ │ Fremhevede: stock cards with chart + AI summary     │                              │
│              │ └─ floating composer: "Spør om hva som helst…" [Søk|Computer] [Model] [mic] [send] ─┘
└──────────────┴──────────────────────────────────────────────────────────────────────────────────────┘
Stock page (/finance/TSLA): header [logo tile][Tesla, Inc. 24/650][TSLA · NASDAQ · flag] | Follow, Price alert
  underline tabs: Oversikt, Regnskap, Inntjening, Eiere, Prognoser, Historiske data, Analyse (14/450, pad 14px 0, active = white + 2px underline)
  main: price row (368,12 USD  −42,53 USD ↘ 10,36 %  "Ved stengning"  |  after-hours price) → chart card (1D range, compare, fullscreen) → stats grid 3x3 (Fremtidig P/E, Markedsverdi, Åpning, Historisk P/E, Dagsintervall, Utbytteavkastning, 52-ukers spenn, EPS, Volum) → "Betydelige prisbevegelser" AI-explained timeline
  rail: key-facts card (Symbol, Noteringsdato, CEO, Ansatte, Sektor, Bransje, Land, Børs) label left / value right, description with "Vis mer" → "Analytikerkonsensus" card (Kjøp pill, Bearish 2 / Nøytral 11 / Bullish 15 stacked bar, low-average-high price target slider) → "Inntjeningshistorikk" EPS | Inntekter toggle
```
OVERLAPPING: the composer floats over the content bottom with a soft top fade; chart tooltips and the "Forrige slutt" dashed reference line overlay the chart.

## 1.2 DESIGN TOKENS

```
PALETTE (dark only seen):
  Page          "ink slate":   color(srgb .0824 .0902 .1059) ≈ #15171b   → body
  Surface       "card":        rgb(27,29,33) #1b1d21                     → rail cards, stat blocks
  Text primary  :              #ffffff (body) | #dbdee3 rgb(219,222,227) (titles, tabs)
  Text muted    :              rgba(219,222,227,0.65)
  Hairline      :              rgba(219,222,227,0.14) (most used colour, 6,104 uses) ; faint 0.07 ; fill 0.06
  Loss          :              rgb(220,105,115) #dc6973 muted rose, with 5.5% tinted fill behind
  Gain          :              rgb(83,158,85) #539e55 muted green
  Brand accent  :              teal rgb(31,184,205) #1fb8cd used for markdown highlights and the logo, never for gains
  Colour is desaturated: gain and loss are lower-chroma than FMP's; charts fill below the line with a gradient of the same hue at low alpha.

TYPOGRAPHY SCALE:
  Role        | Family                    | Wt  | Size | Line-Height
  Page/entity | pplxSans (variable)       | 650 | 24   | 30
  Body        | pplxSans                  | 350 | 16   | 24     (variable-font weight 350, lighter than regular)
  UI/tab      | pplxSans                  | 450 | 14   | 20
  Serif       | pplxSerif (18 nodes)      | AI answer text only
  Mono        | pplxMonoCode (36 nodes)   | code
  ⚑ DRAMA NOTES: fine weight steps (350 / 450 / 650) instead of 400 / 500 / 700 give a lighter, more refined texture; numbers are the same size as labels, hierarchy comes from colour (white vs 65% grey).

SPACING: base 4px; tabs pad 14px 0; chips h34; cards ~16px inner pad, gap ~16px
BORDER RADIUS: 4px (chips) | 6px (buttons, pills; 111 uses) | 8px (range chip) | 12px (cards, 26 uses) | 9999px (ticker pills, avatars; 129 uses) | 0 6px 6px 0 (segmented ends)
SHADOW SYSTEM: none on cards
TEXTURE: chart grid is faint dotted/dashed lines; treemap uses flat tiles with 1px gaps
```

## 1.3 SECTION BLUEPRINTS (what to copy)

### Index cards ("Toppaktiva")
2x2 grid at this width, each card h137, 12px radius, 1px hairline, name 16/450 left, change chip right with arrow (↘ 1,01 %), price and absolute change as 14px muted below, sparkline fills the lower half with tinted area and a dashed previous-close line. Tinted background in loss/gain hue at ~5%.

### Accordion ("Markedssammendrag")
First headline open with a 2-line summary, five others collapsed; "Oppdatert for 2 minutter siden" right-aligned muted; source stack "100 kilder" bottom-left. This is an AI-written market brief laid out as a list, not a chat.

### Stock quote rail
Label/value rows with hairlines, 14px; analyst card with a green "Kjøp" pill and a horizontal gradient bar with low / average / high markers.

### Composer
Pill-rounded 12-16px container, 1px hairline, text input, inline mode chips ("Søk", "Computer"), "Model" menu, mic, round send button. Pinned to the bottom of the main column on every page, so asking is always one click away. The page's context ("Spør om hva som helst om Tesla, Inc.") changes per page.

## 1.3b COMPOSITION MAP: Stock chart card
Elements: range chip (1D) | draw/indicator buttons | "Sammenlign" | camera | fullscreen | overflow | watermark "perplexity" top right | dashed previous-close line with label | red line + translucent fill below | after-hours segment drawn in lighter tone | time axis 00 03 06 09 12 15 18 at the bottom | volume bars under the line.

## 1.4 ANIMATION / 1.5 INTERACTIONS / 1.6 STATE
Not fully captured (no hover pass). Seen: accordion open/close, tab switch swaps content without full reload (route change with skeleton), pager arrows on the watchlist (1/3), market dropdown (Amerikanske markeder ▾), range chips, Winners/Losers/Active toggle with the list swapping in place, Oversikt/Regnskap/... tabs as routes.

## 1.7 SCROLL
Document height equals viewport (900px); the content scrolls inside the main container; sidebar and top bar are fixed; composer is pinned. Programmatic scroll worked via wheel events.

## 1.8 TECHNICAL STACK
```
Framework: React (SPA shell, no __NEXT_DATA__ exposed), confidence medium
Animation: CSS
UI Lib:    utility classes, custom variable fonts (pplxSans/pplxSerif/pplxMonoCode)
Charts:    3 canvas elements + 180 SVGs (sparklines are SVG, big charts canvas)
Performance (one run, signed in): DOMContentLoaded 1.9s, load 6.8s, 98 requests, 0.44MB transferred
```
Because it is an SPA with a persistent shell, navigation between tabs and tickers feels instant after the first load, which is where the "fast" feel comes from.

## 1.9 MOTION PHILOSOPHY + COPY VOICE
```
MOTION PHILOSOPHY: Functional. State changes are instant swaps; the only decorative motion is chart drawing and the stacked source avatars. Nothing slides or bounces.
COPY VOICE: Neutral newsroom headlines ("Bitcoin Rebounds Off Near 3-Year Low") followed by one or two sentence AI summaries that state the cause, and admit inference ("so this cause is an inference"). Always with a source count.
```
