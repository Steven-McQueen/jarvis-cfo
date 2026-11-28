"""Spotify control tool server for OpenJarvis (MCP, stdio).

Lets the Jarvis agent play, pause, skip, search and queue music on your
Spotify account. Playback control needs Spotify Premium. Sign in once with
sign_in.py; tokens refresh automatically after that.
"""
from __future__ import annotations

import asyncio
import json
import os
import sys
import time
from typing import Any, Callable, Dict, List, Optional

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spotify_api as sp  # noqa: E402

import mcp.types as types  # noqa: E402
from mcp.server.lowlevel import Server  # noqa: E402
from mcp.server.stdio import stdio_server  # noqa: E402


def _fmt_track(t: Dict[str, Any]) -> str:
    artists = ", ".join(a["name"] for a in t.get("artists", []))
    return f"{t.get('name')} by {artists}"


def _devices() -> List[Dict[str, Any]]:
    return (sp.call("GET", "/me/player/devices") or {}).get("devices", [])


def _ensure_device() -> Optional[str]:
    """Return a device id to play on, opening the Spotify app if none is available."""
    devs = _devices()
    if any(d.get("is_active") for d in devs):
        return None  # Spotify uses the active device by default
    if not devs and sys.platform == "win32":
        try:
            os.startfile("spotify:")  # type: ignore[attr-defined]
        except OSError:
            pass
        for _ in range(15):
            time.sleep(1)
            devs = _devices()
            if devs:
                break
    if not devs:
        raise RuntimeError("No Spotify device found. Open the Spotify app on a computer or phone and try again.")
    computers = [d for d in devs if d.get("type") == "Computer"]
    return (computers or devs)[0]["id"]


def _player(method: str, path: str, *, params: Optional[dict] = None, body: Optional[dict] = None) -> Any:
    params = dict(params or {})
    dev = _ensure_device()
    if dev:
        params["device_id"] = dev
    return sp.call(method, f"/me/player{path}", params=params, body=body)


def _search(query: str, kind: str) -> Dict[str, Any]:
    res = sp.call("GET", "/search", params={"q": query, "type": kind, "limit": 1})
    items = (res or {}).get(kind + "s", {}).get("items", [])
    items = [i for i in items if i]
    if not items:
        raise RuntimeError(f"Nothing found on Spotify for {kind} '{query}'.")
    return items[0]


def now_playing(_: dict) -> str:
    cur = sp.call("GET", "/me/player")
    if not cur or not cur.get("item"):
        return "Nothing is playing right now."
    state = "Playing" if cur.get("is_playing") else "Paused"
    dev = (cur.get("device") or {}).get("name", "unknown device")
    return f"{state}: {_fmt_track(cur['item'])} on {dev}."


def play(args: dict) -> str:
    query = (args.get("query") or "").strip()
    kind = args.get("kind") or "track"
    if not query:
        _player("PUT", "/play")
        return "Resumed playback."
    item = _search(query, kind)
    if kind == "track":
        _player("PUT", "/play", body={"uris": [item["uri"]]})
        return f"Playing {_fmt_track(item)}."
    _player("PUT", "/play", body={"context_uri": item["uri"]})
    return f"Playing {kind} {item.get('name')}."


def pause(_: dict) -> str:
    _player("PUT", "/pause")
    return "Paused."


def next_track(_: dict) -> str:
    _player("POST", "/next")
    return "Skipped to the next track."


def previous_track(_: dict) -> str:
    _player("POST", "/previous")
    return "Went back to the previous track."


def set_volume(args: dict) -> str:
    vol = max(0, min(100, int(args.get("percent", 50))))
    _player("PUT", "/volume", params={"volume_percent": vol})
    return f"Volume set to {vol}%."


def shuffle(args: dict) -> str:
    on = bool(args.get("on", True))
    _player("PUT", "/shuffle", params={"state": "true" if on else "false"})
    return f"Shuffle {'on' if on else 'off'}."


def add_to_queue(args: dict) -> str:
    item = _search(args["query"], "track")
    _player("POST", "/queue", params={"uri": item["uri"]})
    return f"Added {_fmt_track(item)} to the queue."


def list_devices(_: dict) -> str:
    devs = _devices()
    if not devs:
        return "No Spotify devices are online. Open Spotify on a computer or phone."
    return "\n".join(f"{d['name']} ({d['type']}){' - active' if d.get('is_active') else ''}" for d in devs)


def transfer_playback(args: dict) -> str:
    name = args["device"].lower()
    match = [d for d in _devices() if name in d["name"].lower()]
    if not match:
        raise RuntimeError(f"No device matching '{args['device']}'. Try list_devices.")
    sp.call("PUT", "/me/player", body={"device_ids": [match[0]["id"]], "play": True})
    return f"Moved playback to {match[0]['name']}."


def recently_played(args: dict) -> str:
    limit = max(1, min(50, int(args.get("limit", 10))))
    res = sp.call("GET", "/me/player/recently-played", params={"limit": limit})
    items = (res or {}).get("items", [])
    return "\n".join(_fmt_track(i["track"]) for i in items) or "No recent plays."


def _obj(props: dict, required: Optional[list] = None) -> dict:
    return {"type": "object", "properties": props, "required": required or []}


TOOLS: Dict[str, tuple[str, dict, Callable[[dict], str]]] = {
    "spotify_now_playing": ("Show what is playing on Spotify right now.", _obj({}), now_playing),
    "spotify_play": (
        "Play music on Spotify. With no query, resume playback. Otherwise search and play the best match.",
        _obj({
            "query": {"type": "string", "description": "What to play, e.g. 'Coldplay Yellow' or 'lofi beats'"},
            "kind": {"type": "string", "enum": ["track", "artist", "album", "playlist"],
                     "description": "What the query is. Default track."},
        }),
        play,
    ),
    "spotify_pause": ("Pause Spotify playback.", _obj({}), pause),
    "spotify_next": ("Skip to the next track.", _obj({}), next_track),
    "spotify_previous": ("Go back to the previous track.", _obj({}), previous_track),
    "spotify_volume": ("Set Spotify volume.", _obj({"percent": {"type": "integer", "minimum": 0, "maximum": 100}}, ["percent"]), set_volume),
    "spotify_shuffle": ("Turn shuffle on or off.", _obj({"on": {"type": "boolean"}}, ["on"]), shuffle),
    "spotify_queue": ("Add a song to the Spotify queue.", _obj({"query": {"type": "string"}}, ["query"]), add_to_queue),
    "spotify_devices": ("List the devices Spotify can play on.", _obj({}), list_devices),
    "spotify_transfer": ("Move playback to another device by name.", _obj({"device": {"type": "string"}}, ["device"]), transfer_playback),
    "spotify_recent": ("List recently played tracks.", _obj({"limit": {"type": "integer", "minimum": 1, "maximum": 50}}), recently_played),
}

server = Server("spotify-control")


@server.list_tools()
async def list_tools() -> list[types.Tool]:
    return [types.Tool(name=n, description=d, inputSchema=s) for n, (d, s, _) in TOOLS.items()]


@server.call_tool()
async def call_tool(name: str, arguments: dict) -> list[types.TextContent]:
    if name not in TOOLS:
        text = json.dumps({"error": f"unknown tool {name}"})
    else:
        try:
            text = await asyncio.to_thread(TOOLS[name][2], arguments or {})
        except Exception as exc:  # report to the agent instead of crashing
            text = json.dumps({"error": str(exc)})
    return [types.TextContent(type="text", text=text)]


async def main() -> None:
    async with stdio_server() as (read, write):
        await server.run(read, write, server.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
