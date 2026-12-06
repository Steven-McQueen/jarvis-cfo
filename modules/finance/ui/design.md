# Design: AlphaStream Intelligence (finance UI)

The locked system. Pages share it. Change it on purpose; this file is the rule.

## System
- Genre: modern-minimal, app screens
- Theme: Vantage, chosen by Andreas on 2026-12-06 (redesign: full, rolled out in steps)
- Ground: blue-black in three steps (`--color-paper`, `-2`, `-3`), pale steel ink, hairline rules
- Type: Geologica (light display, 300, sharpened corners), Atkinson Hyperlegible Mono for measured figures, tabular numbers
- Frames: hairline boxes drawn at their corners for data panels, radius 4px, no shadows

## Colour roles
- Lime (`--color-accent`): the one signal. Primary action, live, found, the AI's marks.
- Green and red (`--positive`, `--negative`): gains and losses only. Never a series colour, never decoration.
- Chart series: blue, amber, purple, cyan, grey from the tokens.

## Tokens
`src/tokens.css` is the source of truth. `src/index.css` maps the older shadcn and chat tokens onto it, so every page follows. Do not add colour or font literals outside those two files.

## Rules
- No tracked capitals, no eyebrows, no section numbers, no middle-dot meta strings, no arrows glued to link text.
- No `transition: all`; animate transform and opacity only.
- One primary button style, one container width, one radius per nesting level. No card inside a card.
- Intelligence Center is redesigned last, with sign-off on a screenshot first.
