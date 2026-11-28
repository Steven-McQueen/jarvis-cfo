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
- `frontend/src/pages/SettingsPage.tsx`: new **Finance** section for those keys; `ApiKeyInput` gains `serverStored` so they are kept in `credentials.toml` in the desktop app too.
- `src/openjarvis/connectors/oauth.py`: the Spotify sign-in also asks for playback scopes.
- `src/openjarvis/tools/spotify_control.py` (new) and `tools/__init__.py`: a `spotify` tool (play, pause, skip, volume, shuffle, queue, devices, transfer, now playing, recent) that uses the Spotify connector's tokens and refreshes them.
- `src/openjarvis/server/finance_mount.py` (new) and `server/app.py`: the server serves the AlphaStream UI build at `/finance-app/` and forwards `/finance-api/` to the finance backend on 8001.
- `src/openjarvis/server/middleware.py`: `/finance-app` and `/finance-api` responses may be framed by Jarvis and load web resources (market data, logos, sign-in).
- `frontend/src/pages/FinancePage.tsx` (new), `App.tsx`, `components/Sidebar/Sidebar.tsx`: **Finance** in the sidebar shows the finance app.
- `frontend/src/styles/jarvis-cfo-theme.css` (new), `main.tsx`: AlphaStream colours and fonts over the OpenJarvis palette.
- `frontend/vite.config.ts`: the offline service worker leaves `/finance-app` and `/finance-api` to the server.
- `frontend/src-tauri/tauri.conf.json`: the desktop app may frame the local server (for the Finance page).
