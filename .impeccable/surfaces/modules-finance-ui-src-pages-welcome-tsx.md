---
version: 1
slug: "modules-finance-ui-src-pages-welcome-tsx"
primary_target: "modules/finance/ui/src/pages/Welcome.tsx"
related_targets: ["modules/finance/ui/src/components/brand/SplashScreen.tsx","modules/finance/ui/src/components/auth/AuthStage.tsx","modules/finance/ui/src/components/layout/SecondaryNav.tsx","modules/finance/ui/src/components/layout/TopBar.tsx","modules/finance/ui/src/index.css"]
---

# Surface brief: AlphaStream redesign (welcome, splash, sign-in, app chrome)

Scope: the welcome page (Persuade), splash and sign-in (Persuade), and the app shell and pages (Operate) of AlphaStream Intelligence. The stock detail sheet is out of scope and keeps its previous look.
Audience and job: Andreas and other individual investors who research stocks locally. The welcome page must make the agent's mechanism plain and send them into the Workspace; the app must stay a fast working terminal.
Constraints: Source Serif 4 headings and Inter UI (brand commitment); green and red only for gains and losses; tokens in src/index.css; local first, no CDN scripts or remote media; works inside the Jarvis frame at 65% scale.
Pinned by Andreas (2026-12-13): "Use the motionsites connector to find free templates and just tweak them". Templates: Vesper (agent-wave) for the hero, Agentlab (atlas-lab) for the feature bento and card language. References that set the craft bar: Wealthcore, Agentlab, Ledgely, Kova.

## Direction contract

THESIS: One quiet monochrome lab: the market's data drawn as a single moving particle wave, and the agent's work shown as plain line drawings on graphite. It refuses the neon accent, the glowing dashboard screenshot and the fire orb of the last version.

OWN-WORLD: Black ground, white ink, greys at 58 to 70 percent, graphite cards (#1B1D1E to #141617) with a 6 percent white hairline and a soft top-left light. Liquid-metal pills for navigation and secondary actions, a white metal rectangle for the primary action, with a light sweep on hover. Headlines in Inter with one Source Serif italic phrase in grey. Colour appears only in data: green and red for gains and losses, quiet greys and a cool silver-blue for chart series.

STORY: The visitor reads that AlphaStream is their own AI analyst running on their computer, sees in the bento how a report is planned, built, sourced and refreshed, learns which data and models it uses, and opens the Workspace.

FIRST VIEWPORT: Full-bleed black with a white particle ribbon sweeping across the upper two thirds and dust specks around it. Header: logo left, one liquid-metal pill per page section (three: Product, How it works, Questions; Vesper shows four, the page has three sections) centred, "Open the Workspace" white rectangle right. Copy bottom-centred: two-line Inter headline with a grey Source Serif italic phrase, one sentence, white "Open the Workspace" and frosted "See how it works". A row of three plain facts along the bottom edge.

FORM: seed: none (pinned) "Use the motionsites connector to find free templates and just tweak them". Templates chosen from the free MotionSites library and named to the user: Vesper (agent-wave) for the hero and Agentlab (atlas-lab) for the sections. The grey serif italic phrase appears once per surface at most (hero and closing heading on this page). Signature interaction: the ribbon leans toward the cursor and slowly re-forms; feature panels draw their line diagrams in once. Motion grammar: masked line rises, soft fades, strokes drawing; nothing bounces. In the app the language lends type, palette, density and one move: the page dock uses the liquid-metal pills.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
