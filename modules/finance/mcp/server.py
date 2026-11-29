"""AlphaStream finance tool server (MCP, stdio).

Exposes the AlphaStream copilot's tool registry
(``backend/services/chat/tools.py``) to the Jarvis agent, so the same
assistant that reads your calendar can also look up a company's
fundamentals or analyst view.

Run by OpenJarvis as a subprocess, configured in
``config/openjarvis-mcp-servers.example.json``. It needs the finance
backend's Python environment and its ``backend/.env`` (FMP_API_KEY etc.).

Every finance tool only fetches data. The one extra tool, post_to_workspace,
leaves a short note in the Workspace inbox for the user to pin or dismiss.
Nothing here trades or pays.
"""

from __future__ import annotations

import asyncio
import io
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"

# stdout is the MCP protocol channel. The backend prints log lines on
# import and during calls, which would corrupt the stream, so keep a private
# handle on the real stdout for the protocol and send everything else that
# writes to stdout (fd 1 and sys.stdout) to stderr.
_protocol_out = io.TextIOWrapper(
    os.fdopen(os.dup(sys.stdout.fileno()), "wb"), encoding="utf-8", newline="\n"
)
os.dup2(sys.stderr.fileno(), sys.stdout.fileno())
sys.stdout = sys.stderr

sys.path.insert(0, str(BACKEND_DIR))
os.chdir(BACKEND_DIR)

import jarvis_credentials  # noqa: E402  (backend/jarvis_credentials.py)

# Keys saved in Jarvis Settings > Finance win; backend/.env is the fallback.
jarvis_credentials.apply()
try:
    from dotenv import load_dotenv

    load_dotenv(BACKEND_DIR / ".env")
except ImportError:  # python-dotenv is in the backend requirements
    pass

_PLACEHOLDER = "missing-add-it-in-jarvis-settings"
if not os.environ.get("FMP_API_KEY"):
    # Let the tools load so they show up in Jarvis; calls explain what is missing.
    os.environ["FMP_API_KEY"] = _PLACEHOLDER
_creds_mtime = jarvis_credentials.mtime()


def _refresh_keys() -> None:
    """Pick up keys changed in Jarvis Settings without restarting Jarvis."""
    global _creds_mtime
    current = jarvis_credentials.mtime()
    if current == _creds_mtime:
        return
    _creds_mtime = current
    keys = jarvis_credentials.apply()
    for mod_name, mod in list(sys.modules.items()):
        if mod is None or not (mod_name == "config" or mod_name.startswith("services.")):
            continue
        for k, v in keys.items():
            if hasattr(mod, k):
                setattr(mod, k, v)
    fmp = getattr(sys.modules.get("services.fmp_client"), "fmp_client", None)
    if fmp is not None and "FMP_API_KEY" in keys:
        fmp.api_key = keys["FMP_API_KEY"]

import anyio  # noqa: E402
import mcp.types as types  # noqa: E402
from mcp.server.lowlevel import Server  # noqa: E402
from mcp.server.stdio import stdio_server  # noqa: E402

try:
    from services.chat import tools as finance_tools  # noqa: E402

    _IMPORT_ERROR: str | None = None
except Exception as exc:  # e.g. FMP_API_KEY missing from backend/.env
    finance_tools = None
    _IMPORT_ERROR = f"{type(exc).__name__}: {exc}"
    print(f"[alphastream-mcp] finance tools unavailable: {_IMPORT_ERROR}", file=sys.stderr)

server: Server = Server("alphastream-finance")

_POST_TOOL = types.Tool(
    name="post_to_workspace",
    description=(
        "Leave a short Markdown note in the user's AlphaStream Workspace, for "
        "example the result of a scheduled check. The user sees it in an inbox "
        "and decides whether to pin it as a note. Use for findings worth "
        "reading, not for routine status."
    ),
    inputSchema={
        "type": "object",
        "properties": {
            "title": {"type": "string", "description": "Short title, at most 80 characters."},
            "text": {"type": "string", "description": "The note, Markdown, at most 4000 characters."},
        },
        "required": ["title", "text"],
    },
)


def _post_to_workspace(arguments: dict) -> str:
    import json

    from services import workspace_inbox

    try:
        item = workspace_inbox.add_item(
            str(arguments.get("title", "")), str(arguments.get("text", "")), source="scheduled job"
        )
    except ValueError as exc:
        return json.dumps({"error": str(exc)})
    return json.dumps({"ok": True, "id": item["id"]})


@server.list_tools()
async def list_tools() -> list[types.Tool]:
    if finance_tools is None:
        return []
    return [
        types.Tool(
            name=spec.name,
            description=spec.description,
            inputSchema=spec.parameters,
        )
        for spec in finance_tools.get_specs()
    ] + [_POST_TOOL]


@server.call_tool()
async def call_tool(name: str, arguments: dict | None) -> list[types.TextContent]:
    if finance_tools is None:
        return [types.TextContent(type="text", text=f'{{"error": "finance tools unavailable: {_IMPORT_ERROR}"}}')]
    if name == "post_to_workspace":
        return [types.TextContent(type="text", text=await asyncio.to_thread(_post_to_workspace, arguments or {}))]
    # execute_tool never raises; it returns a JSON string, with an "error"
    # key on failure. The FMP client is blocking, so run it in a thread.
    _refresh_keys()
    if os.environ.get("FMP_API_KEY") == _PLACEHOLDER:
        return [types.TextContent(type="text", text='{"error": "No FMP API key yet. Add it in Jarvis Settings > Finance."}')]
    result = await asyncio.to_thread(finance_tools.execute_tool, name, arguments or {})
    return [types.TextContent(type="text", text=result)]


async def main() -> None:
    async with stdio_server(stdout=anyio.wrap_file(_protocol_out)) as (read, write):
        await server.run(read, write, server.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
