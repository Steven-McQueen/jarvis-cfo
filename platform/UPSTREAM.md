# OpenJarvis (vendored, modified)

`platform/openjarvis/` is a copy of [OpenJarvis](https://github.com/open-jarvis/OpenJarvis)
by Stanford Hazy Research, licensed under Apache License 2.0 (see `openjarvis/LICENSE`).
Jarvis CFO builds on it directly so models, keys, connectors and tools are all managed
from OpenJarvis's own Settings, Data Sources and tool list.

- Upstream commit: `0cdafabb320a3b29219fc9be81d3285269f5436d` (the version first installed on the host, 2026-11-27)
- Left out of the copy: `desktop/src-tauri/binaries/` (macOS Ollama binary) and `assets/openjarvis_demo_reel.webp`.
- Every change we make is listed below and marked in the changed files with a
  `Jarvis CFO:` comment, as Apache 2.0 section 4(b) asks.

## Pulling upstream updates

`scripts/update-openjarvis.ps1 <new-commit>` downloads upstream, diffs it against the
commit above and applies that diff here with a three-way merge, then updates this file.

## Changes from upstream

- `src/openjarvis/core/credentials.py`: new `finance` entry in `TOOL_CREDENTIALS` (FMP required; Finnhub, FRED, NewsAPI optional).
- `src/openjarvis/core/credentials.py`: new `cloud_models` entry (OpenAI, Anthropic, Gemini, DeepSeek, Kimi, OpenRouter, Atlas Cloud keys, all optional). `frontend/src/pages/SettingsPage.tsx` and `lib/api.ts`: in the browser, Settings > API Keys saves cloud model keys to the local server (credentials.toml) and reloads the cloud engine, instead of being greyed out; DeepSeek and Kimi rows added. The desktop app keeps its secure storage. `save_credential`/`delete_credential` also write `finance` and `cloud_models` keys into `modules/finance/backend/.env` (or `JARVIS_CFO_FINANCE_ENV`), replacing the value there.
- `frontend/src/pages/SettingsPage.tsx`: new **Finance** section for those keys; `ApiKeyInput` gains `serverStored` so they are kept in `credentials.toml` in the desktop app too.
- `src/openjarvis/connectors/oauth.py`: the Spotify sign-in also asks for playback scopes.
- `src/openjarvis/tools/spotify_control.py` (new) and `tools/__init__.py`: a `spotify` tool (play, pause, skip, volume, shuffle, queue, devices, transfer, now playing, recent) that uses the Spotify connector's tokens and refreshes them.
- `src/openjarvis/server/finance_mount.py` (new) and `server/app.py`: the server serves the AlphaStream UI build at `/finance-app/` and forwards `/finance-api/` to the finance backend on 8001 (event streams, such as chat answers, are relayed as they arrive).
- `src/openjarvis/system/orchestrator.py`: tools named in a scheduled task or `ask(tools=[...])` also resolve against MCP server tools (the finance tools), instead of being dropped.
- `src/openjarvis/server/middleware.py`: `/finance-app` and `/finance-api` responses may be framed by Jarvis and load web resources (market data, logos, sign-in).
- `frontend/src/pages/FinancePage.tsx` (new; shows the finance app scaled to 65%, and only once it answers, retrying every 3 s), `App.tsx`, `components/Sidebar/Sidebar.tsx`: **Finance** in the sidebar shows the finance app; the active item is a plain tint, without upstream's glowing side bar (PR 26).
- `frontend/src/styles/jarvis-cfo-theme.css` (new), `main.tsx`: AlphaStream colours and fonts over the OpenJarvis palette (Monochrome Lab since PR 26: black, white and grey, a white metal accent with dark ink, and a plain `.hud-backdrop` with faint grain).
- `frontend/vite.config.ts`: the offline service worker leaves `/finance-app` and `/finance-api` to the server.
- `frontend/src-tauri/tauri.conf.json`: the desktop app may frame the local server (for the Finance page).
- `frontend/src/App.tsx`: the analytics/leaderboard pop-up no longer opens by itself.
- AlphaStream Intelligence branding (user-facing only; package, CLI and config names unchanged): `frontend/index.html`, `vite.config.ts` (PWA name and maskable icon), `frontend/public/` icons, `src-tauri/tauri.conf.json` and `src-tauri/icons/`, new `components/AlphaStreamMark.tsx`, the sidebar brand (and "Get Started" left out of the menu), `SetupScreen.tsx`, UI text in `InputArea.tsx`, `Layout.tsx`, `CommandPalette.tsx`, `InferenceSourceSetup.tsx`, `setup/SourceConnectFlow.tsx`, `lib/api.ts`, `pages/AgentsPage.tsx`, `pages/DataSourcesPage.tsx`, `pages/SettingsPage.tsx` (About keeps the OpenJarvis attribution), `types/connectors.ts`; assistant name in `core/config.py`, `agents/deep_research.py`, `cli/_bootstrap.py`, `cli/init_cmd.py`; API title in `server/app.py`; messages in `server/connectors_router.py`, `server/agent_manager_routes.py`, `server/finance_mount.py`.
- `src/openjarvis/server/app_update.py` (new) and `server/app.py`: `GET /v1/app-update` (installed vs newest GitHub release) and `POST /v1/app-update/apply` (runs `scripts/update.ps1`). `frontend/src/components/AppUpdate.tsx` (new) and `pages/SettingsPage.tsx`: version and **Update now** under Settings > About.
- `frontend/src/App.tsx`: a first-time visitor (no `alphastream.welcomed` flag) is sent from the home route to the Finance page, where the splash and welcome tour run.
- `frontend/src/pages/SettingsPage.tsx`: Settings > Models shows whether Claude Code and the Codex CLI are installed and signed in ("Your Claude and ChatGPT plans"); the models themselves are served by the finance backend (`services/chat/cli_provider.py`).
