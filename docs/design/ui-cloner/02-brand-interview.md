# Brand Interview — AlphaStream Intelligence (PREFILLED DRAFT, awaiting Andreas's review)

Reference sites: https://site.financialmodelingprep.com/ (primary), https://skriptr.ai/, https://www.perplexity.ai/finance
Date: 2026-12-07
Source of answers: project memory and PRODUCT.md. Items marked (assumed) are my guess and need his confirmation.

## 1. PRODUCT IDENTITY
AlphaStream Intelligence is an open-source, local-first AI finance terminal in which an agent researches, builds and keeps up to date stock and market reports. Category: AI-native investment research software.

## 2. AUDIENCE PERSONA
Individual investors and finance students, roughly 20 to 40, comfortable with finance data and with running local software (assumed range). Psychographic trait: serious about getting the numbers right, impatient with fluff.

## 3. BRAND FEELING
Solid, fast, clear. (Taken from his words about FMP.)

## 4. COLOR PALETTE
- One non-green accent. Proposal: indigo around #615fff (FMP's accent) (assumed, needs a yes).
- Neutrals: keep AlphaStream's warm dark neutrals (about hsl 40 5% 10% page, 13% cards) and the warm light theme; do not switch to FMP's cool zinc unless he prefers it (assumed).
- Gain and loss: green and red only for gains and losses, never for chrome or chart series. Perplexity-style muted tones (#539e55 / #dc6973) are an option to keep them calm.
- Both dark and light themes first-class.

## 5. PAGE SECTIONS
App pages, not a marketing page (assumed): app shell with sidebar and top bar with ticker search; Intelligence Center (market overview); Stock page (entity header, tabs Overview / Profile / Statements / Ratios / Chart / Analysis / News, main column plus quote rail); Workspace (research report with right-hand quote box); Screener; Settings. A small public landing page is optional and not requested.

## 6. PRIMARY HEADLINE
Not requested for the app (assumed). If a landing page is made: "Research that keeps itself up to date." / "AlphaStream Intelligence builds your stock reports with an AI agent, locally, and refreshes them as the market moves."

## 7. PRIMARY CTA
Action: state a research goal. Button label: "Start a report" (assumed).

## 8. KEY DIFFERENTIATOR
Open-source, runs fully local, and agent-first: the agent builds and owns the research pages, shows its plan and activity, and tells you what changed since you last looked. From PRODUCT.md and the 2026-12-06 positioning.

## 9. ANIMATION INTENSITY
Level: 1 to 2. FMP is about 1 (a ticker plus 150 ms colour hovers); Skriptr about 2 to 3. Keep one easing curve, no scroll effects, reduced-motion respected.

## 10. TECH STACK
React, Vite, Tailwind with the existing CSS variable tokens in modules/finance/ui/src/index.css, shadcn-style components already in the repo, lightweight charts as they are; CSS transitions only; no GSAP. Self-host Inter and Source Serif 4.

## 11. CONTENT ASSETS
Logo: yes. AlphaStream hexagon with a rising stream line, thin line style, set in project files logo/alphastream-final (SVG, favicon, app icons). Keep it as is.
Photography: no. Stock-product screenshots and real data only; no stock photos or illustrations (assumed).
Placeholder aesthetic: not needed.

## 12. SECTION MODIFICATIONS
FMP:
- Floating pill header + ticker tape: ADAPT. Keep the ticker tape idea (AlphaStream already has one); header becomes the Perplexity-style top bar with central ticker search.
- Stock page entity header (logo tile, name, ticker chip, price right with change): KEEP AS-IS pattern.
- Underline tabs: KEEP AS-IS pattern, indigo underline.
- Card with title strip, key-value fact list, segmented range pills: KEEP AS-IS pattern.
- News rail: ADAPT into the right-hand quote and news rail.
- Marketing home sections, hairline grid framing, numbered steps: REMOVE (no landing page).
- Dashboard preview as marketing: REMOVE.
Skriptr:
- Serif display type on warm paper: ADAPT for Workspace report titles and the light theme.
- Product components that show graded states and sources ("Correct", "On pace", source line): ADAPT as agent status chips and source lines under AI claims.
- Dimmed feature list / pinned walkthrough / illustrations / video / forest green: REMOVE.
Perplexity Finance:
- App shell (sidebar, top bar, 300px rail, pinned composer with page-aware placeholder): ADAPT. The composer becomes the agent prompt bar.
- Accordion market brief with source count and update stamp: KEEP AS-IS pattern for the Intelligence Center brief.
- Index cards with sparkline and tinted fill: ADAPT.
- Analyst consensus card with target-price marker: ADAPT.
- Heatmap treemap: ADAPT for the market overview.

ADDED sections (not in reference):
- Agent activity rail and "since you last looked" strip: the core differentiator, not present in any reference.
- Source line and confidence/inference note under every AI statement.
