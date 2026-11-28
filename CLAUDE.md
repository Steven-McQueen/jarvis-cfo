# CLAUDE.md

Guidance for Claude Code in the AlphaStream Intelligence monorepo (repo name `jarvis-cfo`).

The product is called **AlphaStream Intelligence** everywhere a person sees it (UI, window titles, icons, shortcuts, script messages, docs). Internal names keep upstream's (`openjarvis` package, `jarvis` CLI, `~/.openjarvis`, `JARVIS_CFO_*` env vars, the `Jarvis CFO:` change marker). Brand assets are in `assets/brand/`.

## What this repo is

One local AI workspace built from two projects:
- `platform/openjarvis/` is our own copy of OpenJarvis (Apache-2.0), and it is the app: chat, Settings, Data Sources, tools, and the Finance section. Changes to it are allowed. Mark each one with a `Jarvis CFO:` comment and list it in `platform/UPSTREAM.md`, so `scripts/update-openjarvis.ps1` can merge upstream releases.
- `modules/finance/` is AlphaStream Intelligence (backend, ui, notebooks, docs). Its own rules are in `modules/finance/CLAUDE.md` and still apply inside that folder.

## Rules

- Jarvis is the single control panel. Keys go in OpenJarvis's credentials store (`TOOL_CREDENTIALS` in `core/credentials.py`, entered in Settings), accounts go through its Data Sources connectors, and tools are switched on in its config. No module keeps its own key file, except as a fallback for running it standalone.
- A module reaches the agent as native OpenJarvis tools or an MCP tool server in `modules/<name>/mcp/`, and the app as one sidebar entry. Modules do not import each other's code.
- Local first: no module may send personal data to a cloud model unless the user picked that model. Banking and Accounting must work with local models only.
- Never commit secrets. Keys live in each machine's `~/.openjarvis/credentials.toml` (fallback: the finance backend's `.env`). Commit only `*.example` files.
- Design tokens: AlphaStream's `index.css` is the source of truth. Do not hardcode colours or fonts.
- No emojis in code.
- Windows is the main platform (both computers run Windows). Scripts get a PowerShell version.

## Ports

OpenJarvis 8000 (also serves the Finance app at `/finance-app` and proxies its API at `/finance-api`), AlphaStream backend 8001, AlphaStream UI dev server 8080 (development only), Ollama 11434.
