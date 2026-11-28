# CLAUDE.md

Guidance for Claude Code in the Jarvis CFO monorepo.

## What this repo is

One local AI workspace built from two projects:
- `platform/openjarvis/` is upstream OpenJarvis as a pinned git submodule. Do not edit files inside it. Customisations go in `apps/` or `modules/`, or in OpenJarvis config.
- `modules/finance/` is AlphaStream Intelligence (backend, ui, notebooks, docs). Its own rules are in `modules/finance/CLAUDE.md` and still apply inside that folder.

## Rules

- Every module plugs into the Jarvis agent through an MCP tool server in `modules/<name>/mcp/`, and into the app through one sidebar entry. Modules do not import each other's code.
- Local first: no module may send personal data to a cloud model unless the user picked that model. Banking and Accounting must work with local models only.
- Never commit secrets. Keys live in each machine's `.env` (finance backend) or `~/.openjarvis/credentials.toml` (OpenJarvis). Commit only `*.example` files.
- Design tokens: AlphaStream's `index.css` is the source of truth. Do not hardcode colours or fonts.
- No emojis in code.
- Windows is the main platform (both computers run Windows). Scripts get a PowerShell version.

## Ports

OpenJarvis 8000, AlphaStream backend 8001, AlphaStream UI dev 8080, Ollama 11434.
