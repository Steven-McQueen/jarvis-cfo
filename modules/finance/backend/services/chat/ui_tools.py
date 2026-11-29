"""Workspace UI tools: let the copilot show and build things on the user's screen.

The Workspace page sends a description of what is on screen with each chat
request (``screen``). These tools let the model act on it: focus a ticker,
highlight a panel with a note, and in Build mode add, close, resize and move
panels. The backend never touches the UI itself. It checks each call against
the screen, keeps a simulated copy so later calls in the same answer see
earlier ones (a panel added first can be highlighted next), and the browser
applies the same calls from the ``tool_call`` events in the stream.

Modes, chosen by the user in the copilot dock:
  * ask   - no UI tools; the screen is only context for the answer.
  * guide - focus a ticker, highlight panels, open a workspace.
  * build - everything in guide, plus add, close, resize and move panels.
Nothing here can trade, pay, or change data. It only rearranges the screen,
and every change can be undone from the Workspace page.
"""

from __future__ import annotations

import contextvars
import copy
import re
from typing import Any, Dict, List, Optional

from services.chat import tools
from services.chat.tools import ToolSpec

WIDTHS = {"quarter": 3, "third": 4, "half": 6, "two_thirds": 8, "full": 12}
_SYMBOL_RE = re.compile(r"^[A-Za-z0-9.^=-]{1,12}$")
MAX_PANELS = 40

GUIDE_TOOLS = ("ui_focus_ticker", "ui_highlight_panel", "ui_start_tour", "ui_open_workspace")
BUILD_TOOLS = GUIDE_TOOLS + (
    "ui_add_panel", "ui_add_note", "ui_remove_panel", "ui_resize_panel", "ui_move_panel",
)
MAX_TOUR_STEPS = 8
MAX_NOTE_CHARS = 4000

# The screen for the request being answered; set by chat_service per request.
_screen: contextvars.ContextVar[Optional[Dict[str, Any]]] = contextvars.ContextVar("ui_screen", default=None)


def tool_names_for_mode(mode: Optional[str]) -> List[str]:
    if mode == "build":
        return list(BUILD_TOOLS)
    if mode == "guide":
        return list(GUIDE_TOOLS)
    return []


def begin(screen: Optional[Dict[str, Any]]) -> contextvars.Token:
    """Start a request: keep a private, mutable copy of the screen."""
    return _screen.set(copy.deepcopy(screen) if screen else None)


def end(token: contextvars.Token) -> None:
    try:
        _screen.reset(token)
    except ValueError:
        # The stream was closed from another context; that context never saw the screen.
        _screen.set(None)


# --------------------------------------------------------------------------- #
# Prompt
# --------------------------------------------------------------------------- #

def screen_prompt(screen: Dict[str, Any], mode: Optional[str]) -> str:
    """Describe the screen and the rules for acting on it."""
    lines = [
        "WORKSPACE SCREEN (what the user is looking at right now):",
        f"- Workspace: {screen.get('workspace', '?')}",
        f"- Focus ticker: {screen.get('focusSymbol') or 'none'}",
    ]
    others = [w for w in screen.get("workspaces", []) if w != screen.get("workspace")]
    if others:
        lines.append(f"- Other workspaces: {', '.join(others)}")
    panels = screen.get("panels", [])
    if panels:
        lines.append("- Panels, in screen order:")
        for p in panels:
            sym = f" [{p['symbol']}]" if p.get("symbol") else ""
            lines.append(f"  {p['n']}. {p.get('title') or p.get('label')}{sym} (type {p['type']}, width {p.get('w')}/12)")
    else:
        lines.append("- The workspace is empty.")
    if screen.get("highlighted"):
        lines.append(f"- The user's attention: panel {screen['highlighted']}")

    if mode in ("guide", "build"):
        types_ = screen.get("panelTypes", [])
        if types_:
            lines.append("- Panel types you can add:" if mode == "build" else "- Panel types in this app:")
            for t in types_:
                tag = " (shows one ticker)" if t.get("usesSymbol") else ""
                lines.append(f"  {t['type']}: {t.get('description', '')}{tag}")
        lines.append("")
        lines.append(
            "You share this screen with the user and can act on it with the ui_ tools. "
            "Use them when showing beats telling: focus the ticker being discussed, "
            "highlight the panel that answers the question with a one-sentence note. "
            "To walk the user through several panels in order (for example 'explain this "
            "screen'), start a tour with one short note per step."
        )
        if mode == "build":
            lines.append(
                "You may also add, close, resize and move panels when the user asks you to "
                "build or change their view. Make the smallest change that does the job, and "
                "never remove a panel the user did not ask to remove. To leave a finding on "
                "the screen (a summary, a checklist, key numbers), add a note panel with "
                "ui_add_note."
            )
        lines.append(
            "Refer to panels by their number. After acting, say briefly what you changed; "
            "the user can undo it with one click."
        )
    else:
        lines.append("Use this to understand what 'this' or 'that panel' refers to.")
    return "\n".join(lines)


# --------------------------------------------------------------------------- #
# Handlers: check against the simulated screen, then update it
# --------------------------------------------------------------------------- #

def _state() -> Dict[str, Any]:
    screen = _screen.get()
    if screen is None:
        raise RuntimeError("no workspace screen in this chat; UI tools only work from the Workspace page")
    return screen


def _panel_index(screen: Dict[str, Any], panel: Any) -> int:
    panels = screen.get("panels", [])
    try:
        n = int(panel)
    except (TypeError, ValueError):
        n = 0
    if 1 <= n <= len(panels):
        return n - 1
    for i, p in enumerate(panels):
        if p.get("id") == panel:
            return i
    raise ValueError(f"no panel {panel!r}; there are {len(panels)} panels, numbered from 1")


def _renumber(screen: Dict[str, Any]) -> None:
    for i, p in enumerate(screen.get("panels", [])):
        p["n"] = i + 1


def _err(msg: str) -> Dict[str, Any]:
    return {"error": msg}


def _h_focus(symbol: str) -> Dict[str, Any]:
    screen = _state()
    if not isinstance(symbol, str) or not _SYMBOL_RE.match(symbol):
        return _err(f"{symbol!r} is not a ticker symbol")
    screen["focusSymbol"] = symbol.upper()
    return {"ok": True, "focusSymbol": screen["focusSymbol"]}


def _h_highlight(panel: Any, note: str = "") -> Dict[str, Any]:
    screen = _state()
    try:
        i = _panel_index(screen, panel)
    except ValueError as exc:
        return _err(str(exc))
    screen["highlighted"] = i + 1
    return {"ok": True, "highlighted": i + 1, "note": (note or "")[:240]}


def _h_tour(steps: Any) -> Dict[str, Any]:
    screen = _state()
    if not isinstance(steps, list) or not steps:
        return _err("steps must be a non-empty list of {panel, note}")
    if len(steps) > MAX_TOUR_STEPS:
        return _err(f"a tour has at most {MAX_TOUR_STEPS} steps")
    for k, step in enumerate(steps, start=1):
        if not isinstance(step, dict) or not str(step.get("note") or "").strip():
            return _err(f"step {k} needs a panel and a note")
        try:
            _panel_index(screen, step.get("panel"))
        except ValueError as exc:
            return _err(f"step {k}: {exc}")
    screen["highlighted"] = int(steps[0]["panel"]) if str(steps[0]["panel"]).isdigit() else None
    return {"ok": True, "steps": len(steps), "note": "The user steps through the tour with Next and Back."}


def _h_note(text: str, title: Optional[str] = None, width: Optional[str] = None,
            position: Optional[int] = None) -> Dict[str, Any]:
    screen = _state()
    if not isinstance(text, str) or not text.strip():
        return _err("text is required")
    if len(text) > MAX_NOTE_CHARS:
        return _err(f"text is limited to {MAX_NOTE_CHARS} characters")
    if not any(t.get("type") == "note" for t in screen.get("panelTypes", [])):
        return _err("this screen has no note panels")
    if width is not None and width not in WIDTHS:
        return _err(f"width must be one of: {', '.join(WIDTHS)}")
    panels = screen.setdefault("panels", [])
    if len(panels) >= MAX_PANELS:
        return _err(f"a workspace holds at most {MAX_PANELS} panels")
    at = len(panels) if position is None else max(0, min(int(position) - 1, len(panels)))
    panels.insert(at, {"id": None, "type": "note", "label": "Note", "title": title, "w": WIDTHS.get(width or "", 4)})
    _renumber(screen)
    return {"ok": True, "panel": at + 1, "panels": len(panels)}


def _h_open_workspace(name: str) -> Dict[str, Any]:
    screen = _state()
    names = screen.get("workspaces", [])
    match = next((w for w in names if w.lower() == str(name).lower()), None)
    if not match:
        return _err(f"no workspace named {name!r}; there are: {', '.join(names)}")
    # The other workspace's panels are unknown here, so later panel tools would be guesses.
    screen["workspace"] = match
    screen["panels"] = []
    return {"ok": True, "workspace": match, "note": "Panels of that workspace are not visible to you in this answer."}


def _h_add(panel_type: str, symbol: Optional[str] = None, width: Optional[str] = None,
           position: Optional[int] = None) -> Dict[str, Any]:
    screen = _state()
    known = {t["type"]: t for t in screen.get("panelTypes", [])}
    t = known.get(panel_type)
    if not t:
        return _err(f"unknown panel_type {panel_type!r}; use one of: {', '.join(known)}")
    if symbol is not None and not t.get("usesSymbol"):
        return _err(f"{panel_type} does not take a symbol")
    if symbol is not None and (not isinstance(symbol, str) or not _SYMBOL_RE.match(symbol)):
        return _err(f"{symbol!r} is not a ticker symbol")
    if width is not None and width not in WIDTHS:
        return _err(f"width must be one of: {', '.join(WIDTHS)}")
    panels = screen.setdefault("panels", [])
    if len(panels) >= MAX_PANELS:
        return _err(f"a workspace holds at most {MAX_PANELS} panels")
    at = len(panels) if position is None else max(0, min(int(position) - 1, len(panels)))
    panels.insert(at, {
        "id": None,
        "type": panel_type,
        "label": t.get("label", panel_type),
        "symbol": symbol.upper() if symbol else None,
        "w": WIDTHS.get(width or "", t.get("defaultW")),
    })
    _renumber(screen)
    return {"ok": True, "panel": at + 1, "panels": len(panels)}


def _h_remove(panel: Any) -> Dict[str, Any]:
    screen = _state()
    try:
        i = _panel_index(screen, panel)
    except ValueError as exc:
        return _err(str(exc))
    removed = screen["panels"].pop(i)
    _renumber(screen)
    return {"ok": True, "removed": removed.get("title") or removed.get("label"), "panels": len(screen["panels"])}


def _h_resize(panel: Any, width: Optional[str] = None, height: Optional[int] = None) -> Dict[str, Any]:
    screen = _state()
    try:
        i = _panel_index(screen, panel)
    except ValueError as exc:
        return _err(str(exc))
    if width is None and height is None:
        return _err("give width, height or both")
    if width is not None and width not in WIDTHS:
        return _err(f"width must be one of: {', '.join(WIDTHS)}")
    if height is not None and not (2 <= int(height) <= 12):
        return _err("height must be 2 to 12 rows")
    if width is not None:
        screen["panels"][i]["w"] = WIDTHS[width]
    return {"ok": True, "panel": i + 1}


def _h_move(panel: Any, to_position: int) -> Dict[str, Any]:
    screen = _state()
    try:
        i = _panel_index(screen, panel)
    except ValueError as exc:
        return _err(str(exc))
    panels = screen["panels"]
    p = panels.pop(i)
    at = max(0, min(int(to_position) - 1, len(panels)))
    panels.insert(at, p)
    _renumber(screen)
    return {"ok": True, "panel": at + 1}


_PANEL_REF = {"type": "integer", "description": "Panel number as listed on the screen, starting at 1."}
_WIDTH = {"type": "string", "enum": list(WIDTHS), "description": "Panel width."}

UI_SPECS = [
    ToolSpec(
        name="ui_focus_ticker",
        description="Switch the workspace's focus ticker. Quote, chart and news panels without their own ticker follow it.",
        parameters={
            "type": "object",
            "properties": {"symbol": {"type": "string", "description": "Ticker, e.g. 'NVDA'"}},
            "required": ["symbol"],
        },
        handler=_h_focus,
    ),
    ToolSpec(
        name="ui_highlight_panel",
        description="Draw the user's attention to one panel and show a short note on it.",
        parameters={
            "type": "object",
            "properties": {
                "panel": _PANEL_REF,
                "note": {"type": "string", "description": "One short sentence shown on the panel."},
            },
            "required": ["panel", "note"],
        },
        handler=_h_highlight,
    ),
    ToolSpec(
        name="ui_start_tour",
        description="Walk the user through panels in order. Each step highlights one panel with a short note; the user clicks Next and Back.",
        parameters={
            "type": "object",
            "properties": {
                "steps": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "panel": _PANEL_REF,
                            "note": {"type": "string", "description": "One or two short sentences for this step."},
                        },
                        "required": ["panel", "note"],
                    },
                },
            },
            "required": ["steps"],
        },
        handler=_h_tour,
    ),
    ToolSpec(
        name="ui_add_note",
        description="Add a note panel with Markdown text, for findings the user should keep on screen: a summary, key numbers, a checklist.",
        parameters={
            "type": "object",
            "properties": {
                "text": {"type": "string", "description": "Markdown, at most 4000 characters."},
                "title": {"type": "string", "description": "Short panel title."},
                "width": _WIDTH,
                "position": {"type": "integer", "description": "Optional 1-based position; default is the end."},
            },
            "required": ["text"],
        },
        handler=_h_note,
    ),
    ToolSpec(
        name="ui_open_workspace",
        description="Switch to another of the user's workspaces by name.",
        parameters={
            "type": "object",
            "properties": {"name": {"type": "string", "description": "Workspace name"}},
            "required": ["name"],
        },
        handler=_h_open_workspace,
    ),
    ToolSpec(
        name="ui_add_panel",
        description="Add a panel to the workspace. Give a symbol only for panel types that show one ticker; without it they follow the focus ticker.",
        parameters={
            "type": "object",
            "properties": {
                "panel_type": {"type": "string", "description": "One of the panel types listed for the screen."},
                "symbol": {"type": "string", "description": "Optional ticker to pin the panel to."},
                "width": _WIDTH,
                "position": {"type": "integer", "description": "Optional 1-based position; default is the end."},
            },
            "required": ["panel_type"],
        },
        handler=_h_add,
    ),
    ToolSpec(
        name="ui_remove_panel",
        description="Close a panel. Only when the user asked for it.",
        parameters={"type": "object", "properties": {"panel": _PANEL_REF}, "required": ["panel"]},
        handler=_h_remove,
    ),
    ToolSpec(
        name="ui_resize_panel",
        description="Change a panel's width and/or height.",
        parameters={
            "type": "object",
            "properties": {
                "panel": _PANEL_REF,
                "width": _WIDTH,
                "height": {"type": "integer", "description": "Height in rows, 2 to 12."},
            },
            "required": ["panel"],
        },
        handler=_h_resize,
    ),
    ToolSpec(
        name="ui_move_panel",
        description="Move a panel to another position in the screen order.",
        parameters={
            "type": "object",
            "properties": {
                "panel": _PANEL_REF,
                "to_position": {"type": "integer", "description": "New 1-based position."},
            },
            "required": ["panel", "to_position"],
        },
        handler=_h_move,
    ),
]

tools.register(UI_SPECS)
