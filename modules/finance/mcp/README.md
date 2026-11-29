# Finance tool server

Exposes the AlphaStream copilot tools (`backend/services/chat/tools.py`) to
OpenJarvis over MCP (stdio). OpenJarvis starts this script itself, so the
AlphaStream web server does not need to be running for Jarvis to use the tools.

Tools (read-only): search_symbol, get_company_snapshot, get_fundamentals,
get_analyst_view, get_recent_news, get_peers, get_financial_statement,
get_dividends, get_technical_indicator, get_insider_trades, get_key_executives,
check_price_move (did a stock move at least N percent today).

One tool writes: `post_to_workspace(title, text)` leaves a note in the Workspace
inbox (`backend/data/workspace_inbox.json`). The user pins or dismisses it in the
Workspace page. It is how a scheduled job reports back.

## Install

Use the backend's own virtual environment, since the tools import backend code:

```powershell
cd modules\finance\backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt -r ..\mcp\requirements.txt
```

`scripts\setup-finance.ps1` does the same from the repo root.

API keys come from `backend\.env` (FMP_API_KEY is required). If it is missing,
the server still starts, lists no tools, and logs the reason to stderr.

## Register with OpenJarvis

Run `scripts\register-finance-tools.ps1`. It writes
`config\openjarvis-mcp-servers.json` with this machine's paths and adds a
`[tools.mcp]` block to `~/.openjarvis/config.toml` (after taking a backup).

## Notes

- Pinned to `mcp>=1.9,<2`: 2.x removed the `Server.list_tools` decorator.
- The server moves all backend prints to stderr so they cannot corrupt the
  MCP protocol stream on stdout.
