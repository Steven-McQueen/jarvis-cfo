# Jarvis CFO

One local AI workspace: OpenJarvis as the assistant and app shell, AlphaStream Intelligence as the Finance module, with Banking and Accounting to follow. The AI runs on your own computer; cloud models and cloud data sources are opt-in.

Architecture proposal: see `docs/ARCHITECTURE.md`.

## Layout

| Folder | What it is | Status |
| --- | --- | --- |
| `platform/openjarvis/` | Our own copy of OpenJarvis: the one app (chat, Settings, Data Sources, tools, Finance section), restyled with AlphaStream's design. Changes are listed in `platform/UPSTREAM.md`. | Based on upstream `0cdafab` |
| `apps/mobile/` | Phone access to the host (PWA over Tailscale, later native) | Planned |
| `modules/finance/backend/` | AlphaStream FastAPI backend | Imported |
| `modules/finance/ui/` | AlphaStream React frontend | Imported |
| `modules/finance/mcp/` | Tool server that lets the Jarvis agent call AlphaStream's finance tools | Phase 1 |
| `modules/finance/notebooks/` | Local Jupyter setup used by the Notebook page | Imported |
| `modules/banking/` | Banking module (PSD2, read-only) | Planned (Phase 3) |
| `modules/accounting/` | Accounting / ledger module | Planned (Phase 4) |
| `design/` | Shared design tokens (from AlphaStream's `index.css`) | Planned |
| `config/` | Example configs. No secrets. | Phase 1 |
| `scripts/` | Setup and start scripts per computer | Phase 1 |

## Two computers

- **Host** (MateBook X Pro now, the new computer later): runs OpenJarvis, the finance backend and the tool server.
- **Dev laptop**: for coding. Can run the finance module on its own.

Both clone this repo and stay in sync with `git pull`. Keys (`.env`, `~/.openjarvis/credentials.toml`) and local databases stay on each machine and are never committed.

```bash
git clone https://github.com/Steven-McQueen/jarvis-cfo
# host only: build Jarvis and the Finance app
powershell -ExecutionPolicy Bypass -File scripts\install-host.ps1
```

## Ports

| Service | Port |
| --- | --- |
| OpenJarvis server + web app | 8000 |
| AlphaStream backend | 8001 (moved from 8000 to avoid the clash) |
| Finance app inside Jarvis | 8000, at `/finance-app` (API at `/finance-api`) |
| AlphaStream UI dev server (development only) | 8080 |
| Ollama | 11434 |
