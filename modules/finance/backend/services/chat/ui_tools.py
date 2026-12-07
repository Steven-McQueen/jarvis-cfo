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

GUIDE_TOOLS = (
    "ui_focus_ticker", "ui_highlight_panel", "ui_start_tour", "ui_open_workspace", "ui_suggest_next",
    "ui_set_plan", "ui_update_plan",
)
BUILD_TOOLS = GUIDE_TOOLS + (
    "ui_add_panel", "ui_add_note", "ui_add_chart", "ui_add_table", "ui_add_metrics",
    "ui_remove_panel", "ui_resize_panel", "ui_move_panel",
)

# Modules the AI composes. It names tickers and fields; the page fetches every
# number itself, so a generated module never shows a figure the model invented.
# Keep in sync with ui/src/workspace/generated.ts.
STOCK_FIELDS = (
    "price", "change1D", "change1W", "change1M", "changeYTD", "change1Y", "change5Y", "marketCap",
    "peRatio", "eps", "dividendYield", "beta", "grossMargin", "netProfitMargin", "roe", "debtToEquity",
    "revenue", "high1Y", "low1Y",
)
HISTORY_METRICS = (
    "revenue", "gross_profit", "operating_income", "net_income", "eps", "gross_margin",
    "operating_margin", "net_margin", "pe", "ps", "debt_to_equity",
)
PRICE_RANGES = ("1M", "3M", "6M", "1Y", "3Y", "5Y")
MAX_SUGGESTIONS = 3
MAX_PLAN_STEPS = 8
PLAN_STATUSES = ("running", "done", "skipped")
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
            detail = f"; {p['detail']}" if p.get("detail") else ""
            lines.append(f"  {p['n']}. {p.get('title') or p.get('label')}{sym} (type {p['type']}, width {p.get('w')}/12{detail})")
    else:
        lines.append("- The workspace is empty.")
    if screen.get("goal"):
        lines.insert(1, f"- Goal of this page: {screen['goal']}")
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
                "never remove a panel the user did not ask to remove.\n"
                "You are not limited to the ready-made panels. Compose your own modules: "
                "ui_add_chart (price or return history, or a statement or ratio history, for up to "
                "5 tickers), ui_add_table (tickers as rows, fields as columns), ui_add_metrics "
                "(number tiles for one ticker) and ui_add_note (a written report section in "
                "Markdown, with its sources). You only describe what to show; the page fetches "
                "the numbers, so never type figures into a chart or table. In report sections, "
                "only state numbers you got from a data tool in this answer and list where they "
                "came from in sources.\n"
                "When the user gives the page a goal, build it like a short research report: "
                "first a section with the answer in two or three sentences, then the evidence "
                "(charts, tables, key numbers), each with a one-line caption saying what it shows.\n"
                "Build as you go, because you have a limited number of rounds: gather the data "
                "you need in one or two rounds (several tool calls per round), then add the "
                "answer section, then add each piece of evidence. Never spend the whole budget "
                "reading data before the page has its first section."
            )
        lines.append(
            "For any work with more than one step, first show your plan with ui_set_plan "
            "(short steps the user can follow), then mark each step running and done with "
            "ui_update_plan as you go, so the user watches the work happen."
        )
        lines.append(
            "Refer to panels by their number. After acting, say briefly what you changed; "
            "the user can undo it with one click. When there is an obvious next step the user "
            "may want (another comparison, a deeper look), offer it with ui_suggest_next "
            "instead of doing it unasked; at most two per answer."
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
            position: Optional[int] = None, sources: Any = None) -> Dict[str, Any]:
    screen = _state()
    if not isinstance(text, str) or not text.strip():
        return _err("text is required")
    if len(text) > MAX_NOTE_CHARS:
        return _err(f"text is limited to {MAX_NOTE_CHARS} characters")
    if not any(t.get("type") == "note" for t in screen.get("panelTypes", [])):
        return _err("this screen has no note panels")
    if width is not None and width not in WIDTHS:
        return _err(f"width must be one of: {', '.join(WIDTHS)}")
    if sources is not None and (not isinstance(sources, list) or len(sources) > 8
                                or not all(isinstance(x, str) and 0 < len(x) <= 80 for x in sources)):
        return _err("sources must be a list of at most 8 short names")
    panels = screen.setdefault("panels", [])
    if len(panels) >= MAX_PANELS:
        return _err(f"a workspace holds at most {MAX_PANELS} panels")
    at = len(panels) if position is None else max(0, min(int(position) - 1, len(panels)))
    panels.insert(at, {"id": None, "type": "note", "label": "Note", "title": title, "w": WIDTHS.get(width or "", 12)})
    _renumber(screen)
    return {"ok": True, "panel": at + 1, "panels": len(panels)}


def _symbols(value: Any, most: int) -> List[str]:
    if isinstance(value, str):
        value = [value]
    if not isinstance(value, list) or not value:
        raise ValueError("symbols must be a list of tickers")
    if len(value) > most:
        raise ValueError(f"at most {most} tickers")
    out = []
    for sym in value:
        if not isinstance(sym, str) or not _SYMBOL_RE.match(sym):
            raise ValueError(f"{sym!r} is not a ticker symbol")
        out.append(sym.upper())
    return out


def _fields(value: Any, most: int) -> List[str]:
    if not isinstance(value, list) or not value:
        raise ValueError("fields must be a non-empty list")
    if len(value) > most:
        raise ValueError(f"at most {most} fields")
    bad = [f for f in value if f not in STOCK_FIELDS]
    if bad:
        raise ValueError(f"unknown fields {bad}; use: {', '.join(STOCK_FIELDS)}")
    return list(value)


def _insert(screen: Dict[str, Any], entry: Dict[str, Any], position: Optional[int]) -> Dict[str, Any]:
    panels = screen.setdefault("panels", [])
    if len(panels) >= MAX_PANELS:
        return _err(f"a workspace holds at most {MAX_PANELS} panels")
    at = len(panels) if position is None else max(0, min(int(position) - 1, len(panels)))
    panels.insert(at, {"id": None, **entry})
    _renumber(screen)
    return {"ok": True, "panel": at + 1, "panels": len(panels)}


def _h_chart(kind: str, symbols: Any, title: Optional[str] = None, metric: Optional[str] = None,
             range: str = "1Y", period: str = "annual", caption: Optional[str] = None,
             width: Optional[str] = None, position: Optional[int] = None) -> Dict[str, Any]:
    screen = _state()
    if kind not in ("price", "fundamental"):
        return _err("kind must be 'price' or 'fundamental'")
    try:
        syms = _symbols(symbols, 5)
    except ValueError as exc:
        return _err(str(exc))
    if kind == "price" and range not in PRICE_RANGES:
        return _err(f"range must be one of: {', '.join(PRICE_RANGES)}")
    if kind == "fundamental" and metric not in HISTORY_METRICS:
        return _err(f"metric must be one of: {', '.join(HISTORY_METRICS)}")
    if period not in ("annual", "quarter"):
        return _err("period must be 'annual' or 'quarter'")
    if width is not None and width not in WIDTHS:
        return _err(f"width must be one of: {', '.join(WIDTHS)}")
    detail = f"{kind} chart of {', '.join(syms)}" + (f", {metric}" if kind == "fundamental" else f", {range}")
    return _insert(screen, {"type": "chart", "label": "Chart", "title": title, "w": WIDTHS.get(width or "", 12),
                            "detail": detail}, position)


def _h_table(symbols: Any, fields: Any, title: Optional[str] = None, caption: Optional[str] = None,
             width: Optional[str] = None, position: Optional[int] = None) -> Dict[str, Any]:
    screen = _state()
    try:
        syms = _symbols(symbols, 15)
        cols = _fields(fields, 8)
    except ValueError as exc:
        return _err(str(exc))
    if width is not None and width not in WIDTHS:
        return _err(f"width must be one of: {', '.join(WIDTHS)}")
    return _insert(screen, {"type": "table", "label": "Table", "title": title, "w": WIDTHS.get(width or "", 12),
                            "detail": f"table of {', '.join(syms)}: {', '.join(cols)}"}, position)


def _h_metrics(symbol: str, fields: Any, title: Optional[str] = None, caption: Optional[str] = None,
               width: Optional[str] = None, position: Optional[int] = None) -> Dict[str, Any]:
    screen = _state()
    try:
        sym = _symbols(symbol, 1)[0]
        cols = _fields(fields, 8)
    except ValueError as exc:
        return _err(str(exc))
    if width is not None and width not in WIDTHS:
        return _err(f"width must be one of: {', '.join(WIDTHS)}")
    return _insert(screen, {"type": "metrics", "label": "Key numbers", "title": title,
                            "w": WIDTHS.get(width or "", 12), "detail": f"key numbers for {sym}: {', '.join(cols)}"},
                   position)


def _h_suggest(label: str, request: str) -> Dict[str, Any]:
    screen = _state()
    if not isinstance(label, str) or not label.strip() or len(label) > 120:
        return _err("label is required, at most 120 characters")
    if not isinstance(request, str) or not request.strip() or len(request) > 500:
        return _err("request is required, at most 500 characters")
    made = screen.setdefault("_suggested", 0)
    if made >= MAX_SUGGESTIONS:
        return _err(f"at most {MAX_SUGGESTIONS} suggestions per answer")
    screen["_suggested"] = made + 1
    return {"ok": True, "note": "Shown as a card the user can accept or dismiss."}


def _h_set_plan(steps: Any) -> Dict[str, Any]:
    screen = _state()
    if not isinstance(steps, list) or not steps:
        return _err("steps must be a non-empty list of short strings")
    if len(steps) > MAX_PLAN_STEPS:
        return _err(f"a plan has at most {MAX_PLAN_STEPS} steps")
    if not all(isinstance(x, str) and 0 < len(x.strip()) <= 160 for x in steps):
        return _err("each step is a short sentence, at most 160 characters")
    screen["_plan"] = len(steps)
    return {"ok": True, "steps": len(steps)}


def _h_update_plan(step: Any, status: str) -> Dict[str, Any]:
    screen = _state()
    count = screen.get("_plan") or len(screen.get("plan") or [])
    try:
        n = int(step)
    except (TypeError, ValueError):
        return _err("step is the 1-based step number")
    if not count:
        return _err("there is no plan yet; call ui_set_plan first")
    if not 1 <= n <= count:
        return _err(f"step must be 1 to {count}")
    if status not in PLAN_STATUSES:
        return _err(f"status must be one of: {', '.join(PLAN_STATUSES)}")
    return {"ok": True, "step": n, "status": status}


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
        description=(
            "Add a written section (Markdown): the answer to the page's goal, findings, a checklist. "
            "List the data sources behind any numbers in sources."
        ),
        parameters={
            "type": "object",
            "properties": {
                "text": {"type": "string", "description": "Markdown, at most 4000 characters."},
                "title": {"type": "string", "description": "Short panel title."},
                "width": _WIDTH,
                "position": {"type": "integer", "description": "Optional 1-based position; default is the end."},
                "sources": {"type": "array", "items": {"type": "string"},
                            "description": "Where the numbers came from, e.g. ['FMP ratios', '10-Q Nov 2026']."},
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

_TITLE = {"type": "string", "description": "Short module title."}
_CAPTION = {"type": "string", "description": "One line under the module saying what it shows or why it matters."}
_POSITION = {"type": "integer", "description": "Optional 1-based position; default is the end."}

UI_SPECS += [
    ToolSpec(
        name="ui_add_chart",
        description=(
            "Compose a chart module. kind 'price' plots price history (several tickers are shown as % return "
            "over the range so they compare); kind 'fundamental' plots a statement or ratio history. "
            "You only describe it; the page fetches the data."
        ),
        parameters={
            "type": "object",
            "properties": {
                "kind": {"type": "string", "enum": ["price", "fundamental"]},
                "symbols": {"type": "array", "items": {"type": "string"}, "description": "1 to 5 tickers."},
                "metric": {"type": "string", "enum": list(HISTORY_METRICS), "description": "For kind 'fundamental'."},
                "range": {"type": "string", "enum": list(PRICE_RANGES), "description": "For kind 'price'. Default 1Y."},
                "period": {"type": "string", "enum": ["annual", "quarter"], "description": "For kind 'fundamental'."},
                "title": _TITLE,
                "caption": _CAPTION,
                "width": _WIDTH,
                "position": _POSITION,
            },
            "required": ["kind", "symbols", "title"],
        },
        handler=_h_chart,
    ),
    ToolSpec(
        name="ui_add_table",
        description="Compose a comparison table: tickers as rows, chosen fields as columns. The page fetches the values.",
        parameters={
            "type": "object",
            "properties": {
                "symbols": {"type": "array", "items": {"type": "string"}, "description": "1 to 15 tickers."},
                "fields": {"type": "array", "items": {"type": "string", "enum": list(STOCK_FIELDS)},
                           "description": "1 to 8 columns."},
                "title": _TITLE,
                "caption": _CAPTION,
                "width": _WIDTH,
                "position": _POSITION,
            },
            "required": ["symbols", "fields", "title"],
        },
        handler=_h_table,
    ),
    ToolSpec(
        name="ui_add_metrics",
        description="Compose number tiles for one ticker, for the few numbers that matter most. The page fetches the values.",
        parameters={
            "type": "object",
            "properties": {
                "symbol": {"type": "string"},
                "fields": {"type": "array", "items": {"type": "string", "enum": list(STOCK_FIELDS)},
                           "description": "1 to 8 tiles."},
                "title": _TITLE,
                "caption": _CAPTION,
                "width": _WIDTH,
                "position": _POSITION,
            },
            "required": ["symbol", "fields", "title"],
        },
        handler=_h_metrics,
    ),
    ToolSpec(
        name="ui_suggest_next",
        description=(
            "Offer the user a next step as a card on the page, without doing it. If they accept, "
            "the request is sent to you in Build mode."
        ),
        parameters={
            "type": "object",
            "properties": {
                "label": {"type": "string", "description": "What the card says, e.g. 'Add a DCF with today's estimates?'"},
                "request": {"type": "string", "description": "The instruction you will get if the user accepts."},
            },
            "required": ["label", "request"],
        },
        handler=_h_suggest,
    ),
]

UI_SPECS += [
    ToolSpec(
        name="ui_set_plan",
        description="Show the user your plan for this piece of work as a short checklist on the page. Replaces any earlier plan.",
        parameters={
            "type": "object",
            "properties": {
                "steps": {"type": "array", "items": {"type": "string"}, "description": "2 to 8 short steps, in order."},
            },
            "required": ["steps"],
        },
        handler=_h_set_plan,
    ),
    ToolSpec(
        name="ui_update_plan",
        description="Mark a step of your plan as running, done or skipped.",
        parameters={
            "type": "object",
            "properties": {
                "step": {"type": "integer", "description": "1-based step number."},
                "status": {"type": "string", "enum": list(PLAN_STATUSES)},
            },
            "required": ["step", "status"],
        },
        handler=_h_update_plan,
    ),
]

tools.register(UI_SPECS)
