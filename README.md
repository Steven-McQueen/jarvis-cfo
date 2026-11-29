# AlphaStream Intelligence

One local AI workspace and AI CFO, built on OpenJarvis (Apache-2.0, Stanford SAIL) as the assistant and app shell, with Finance as the first module, with Banking and Accounting to follow. The AI runs on your own computer; cloud models and cloud data sources are opt-in.

Architecture proposal: see `docs/ARCHITECTURE.md`. Install and update on Windows: see `docs/INSTALL.md`.

## Layout

| Folder | What it is | Status |
| --- | --- | --- |
| `platform/openjarvis/` | Our own copy of OpenJarvis: the one app (chat, Settings, Data Sources, tools, Finance section), restyled with AlphaStream's design. Changes are listed in `platform/UPSTREAM.md`. | Based on upstream `0cdafab` |
| `apps/mobile/` | Phone access to the host (PWA over Tailscale, later native) | Planned |
| `modules/finance/backend/` | AlphaStream FastAPI backend | Imported |
| `modules/finance/ui/` | AlphaStream React frontend | Imported |
| `modules/finance/mcp/` | Tool server that lets the assistant call AlphaStream's finance tools | Phase 1 |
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

Internal names stay as upstream so updates merge cleanly: the repo `jarvis-cfo`, the `openjarvis` Python package, the `jarvis` command, `~/.openjarvis` and the `JARVIS_CFO_*` settings.

```bash
git clone https://github.com/Steven-McQueen/jarvis-cfo
# host only: build the app and the Finance module, and add the desktop shortcut
powershell -ExecutionPolicy Bypass -File scripts\install-host.ps1
```

## Sharing a database with someone else

Inside AlphaStream Intelligence there is no finance login. Each installation acts as its own user, with an id kept in `finance-local-user` next to `credentials.toml` (`~/.openjarvis`), so two people who point their finance backends at the same database each keep their own watchlist and chats. Set `JARVIS_CFO_LOCAL_USER_ID` to use a specific id, for example an old account's. The standalone AlphaStream app keeps its Supabase sign-in, where each account has its own watchlist.

## Ports

| Service | Port |
| --- | --- |
| AlphaStream Intelligence server + web app (OpenJarvis) | 8000 |
| AlphaStream backend | 8001 (moved from 8000 to avoid the clash) |
| Finance section | 8000, at `/finance-app` (API at `/finance-api`) |
| AlphaStream UI dev server (development only) | 8080 |
| Ollama | 11434 |
