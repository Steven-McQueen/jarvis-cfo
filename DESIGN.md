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

<!-- impeccable:design-map -->
Name: AlphaStream Intelligence
Colors: primary: white-metal hsl(0 0% 96%); secondary: cool-silver oklch(0.82 0.035 255); neutral: lab-black oklch(0.165 0.003 230); data: gain hsl(145 70% 50%); primary: metal-hi hsl(0 0% 100%) (+27 more in the sidecar)
Fonts: Inter Variable (display, headline, title, body-lead, body, label, caption); Source Serif 4 Variable (accent-serif)
Spacing: card-inset 12px, grid-gap 16px, gutter 32px, header 80px, section 128px, section-close 144px, container 1320px, container-wide 1440px
Radius: chip 6px, button-md 6px, button-lg 7px, pill 7px, base 8px, dock 9px, panel 10px, card 14px
North Star: "The Monochrome Lab"
Rules:
- The No-Hue Rule. The interface has no colour of its own.
- The Gain-and-Loss Rule. Green and red mean up and down.
- The Token Rule. Every colour comes from `modules/finance/ui/src/index.css` (mapped through `tailwind.config.ts`, and into the OpenJarvis shell by `platform/openjarvis/frontend/src/styles/jarvis-cfo-theme.css`).
- The One Serif Phrase Rule. The grey Source Serif italic phrase appears at most once per surface (hero, splash, sign-in panel).
- The Sentence-Case Rule. Labels are sentence-case Inter.
- (+1 more)
Elevation:
- Metal rest: inset 0 1px hsl(var(--metal-hi) / 0.9), 0 1px 2px hsl(var(--shadow-deep) / 0.4)
- Metal hover: inset 0 1px hsl(var(--metal-hi)), 0 2px 6px hsl(var(--shadow-deep) / 0.45)
- Pill bevel: inset 0 1px hsl(var(--hairline) / 0.18), inset 0 -1px hsl(var(--shadow-deep) / 0.5), 0 1px 2px hsl(var(--shadow-deep) / 0.5)
- Overlay: 0 16px 40px oklch(0 0 0 / 0.45)
- Frost: backdrop-filter: blur(16px)
Don't:
- Don't use green or red for anything but gains and losses: not an accent, button, tag, chart series or brand mark.
- Don't add eyebrow or kicker labels above headings, leading colour bars on labels, uppercase tracked labels or monospace labels.
- Don't use zero-offset glows, coloured halos or drop shadows on cards.
- Don't make anything bounce; motion rises, fades or draws once.
- Don't load fonts, scripts, video or images from a CDN.
- Don't copy the stock sheet's scoped palette (`[data-surface="stocksheet"]`) to any other surface.
Map: modules/finance/ui/src/lib/tagTones.ts
Map: modules/finance/ui/src/index.css
Map: platform/openjarvis/frontend/src/styles/jarvis-cfo-theme.css
Full: .impeccable/design-full.md (read a section when you need its detail)
