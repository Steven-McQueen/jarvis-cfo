# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Andreas, a finance-focused individual investor and student, working on his own Windows computers (and later his phone over Tailscale). He researches stocks, markets and his portfolio, and wants an AI to do the legwork. Source: project memory and thread, inferred from the thread, not from a fresh interview.

## Product Purpose
AlphaStream Intelligence is a local-first AI finance workspace inside the Jarvis platform. The Workspace page is where an AI agent builds and keeps up to date research pages (reports, charts, tables, due diligence) from a goal the user states.

## Positioning
The agent owns the page: it plans, builds live, refreshes pages and says what changed since the user last looked. The user directs and can ask it to explain, dig deeper or change any module.

## Operating Context
Runs inside the local Jarvis app at /finance-app. Models can be local (Ollama) or an API model the user picked. Data comes from FMP, Finnhub and FRED keys set in Settings.

## Capabilities and Constraints
Existing Workspace logic must keep working: pages from a goal, plan, agent activity, modules (chart, table, tiles, text), keep-up-to-date, autopilot, history and undo. The Intelligence Center is the design reference and must not change. Design tokens live in src/index.css. No emojis in code.

## Brand Commitments
Name AlphaStream Intelligence, hexagon logo with rising line, thin green line style, Source Serif 4 for page headings, Inter for UI. Green and red already mean gain and loss.

## Evidence on Hand
Screenshots in project files under jarvis-cfo/workspace-agent and jarvis-cfo/workspace-polish. No real user testimonials or metrics.

## Product Principles
- Plain and quiet: the page reads like a report, not a dashboard demo.
- The AI's work is visible and reversible.
- Colour carries meaning (gain, loss) and is not used for decoration.
- Local first.

## Accessibility & Inclusion
No specific requirement stated; follow WCAG AA contrast.
