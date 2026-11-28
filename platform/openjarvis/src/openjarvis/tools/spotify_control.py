"""Jarvis CFO: control Spotify playback through the Spotify connector.

Uses the tokens saved when Spotify is connected in Data Sources (the
connector's OAuth sign-in asks for the playback scopes). One tool with an
``action`` argument keeps the tool list short for small local models.
Playback control needs Spotify Premium.
"""

from __future__ import annotations

import base64
import os
import sys
import time
from typing import Any, Dict, List, Optional

import httpx

from openjarvis.core.registry import ToolRegistry
from openjarvis.core.types import ToolResult
from openjarvis.tools._stubs import BaseTool, ToolSpec

_TOOL_NAME = "spotify"
_API = "https://api.spotify.com/v1"
_TOKEN_URL = "https://accounts.spotify.com/api/token"
_ACTIONS = (
    "now_playing",
    "play",
    "pause",
    "next",
    "previous",
    "volume",
    "shuffle",
    "queue",
    "devices",
    "transfer",
    "recent",
)
_KINDS = ("track", "artist", "album", "playlist")


class SpotifyError(RuntimeError):
    pass


def _token_path():
    from openjarvis.connectors.oauth import _CONNECTORS_DIR

    return _CONNECTORS_DIR / "spotify.json"


def _load_tokens() -> Dict[str, Any]:
    from openjarvis.connectors.oauth import load_tokens

    tokens = load_tokens(str(_token_path()))
    if not tokens or not tokens.get("access_token"):
        raise SpotifyError(
            "Spotify is not connected. Connect it in Data Sources > Spotify first."
        )
    return tokens


def _refresh(tokens: Dict[str, Any]) -> Dict[str, Any]:
    from openjarvis.connectors.oauth import save_tokens

    refresh_token = tokens.get("refresh_token")
    client_id = tokens.get("client_id")
    client_secret = tokens.get("client_secret")
    if not (refresh_token and client_id and client_secret):
        raise SpotifyError(
            "Spotify sign-in expired. Reconnect it in Data Sources > Spotify."
        )
    basic = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()
    resp = httpx.post(
        _TOKEN_URL,
        data={"grant_type": "refresh_token", "refresh_token": refresh_token},
        headers={"Authorization": f"Basic {basic}"},
        timeout=30.0,
    )
    if resp.status_code >= 400:
        raise SpotifyError(
            "Spotify sign-in expired. Reconnect it in Data Sources > Spotify."
        )
    data = resp.json()
    tokens["access_token"] = data["access_token"]
    if data.get("refresh_token"):
        tokens["refresh_token"] = data["refresh_token"]
    tokens["expires_at"] = int(time.time()) + int(data.get("expires_in", 3600)) - 60
    save_tokens(str(_token_path()), tokens)
    return tokens


def _call(
    method: str,
    path: str,
    *,
    params: Optional[dict] = None,
    body: Optional[dict] = None,
) -> Any:
    tokens = _load_tokens()
    if tokens.get("expires_at") and tokens["expires_at"] < time.time():
        tokens = _refresh(tokens)
    for attempt in range(2):
        resp = httpx.request(
            method,
            f"{_API}{path}",
            params=params,
            json=body,
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
            timeout=30.0,
        )
        if resp.status_code == 401 and attempt == 0:
            tokens = _refresh(tokens)
            continue
        break
    if resp.status_code == 204 or not resp.content:
        return None
    if resp.status_code >= 400:
        try:
            msg = resp.json().get("error", {}).get("message", resp.text)
        except ValueError:
            msg = resp.text
        if resp.status_code == 403 and "scope" in str(msg).lower():
            msg = (
                "Spotify was connected without playback access. Disconnect and "
                "reconnect Spotify in Data Sources."
            )
        elif resp.status_code == 403:
            msg = f"{msg} (playback control needs Spotify Premium)"
        raise SpotifyError(f"Spotify: {msg}")
    return resp.json()


def _fmt_track(t: Dict[str, Any]) -> str:
    artists = ", ".join(a.get("name", "") for a in t.get("artists", []))
    return f"{t.get('name')} by {artists}"


def _devices() -> List[Dict[str, Any]]:
    return (_call("GET", "/me/player/devices") or {}).get("devices", [])


def _ensure_device() -> Optional[str]:
    """Device id to play on, opening the Spotify app on Windows if none is online."""
    devs = _devices()
    if any(d.get("is_active") for d in devs):
        return None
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
        raise SpotifyError(
            "No Spotify device is online. Open Spotify on a computer or phone."
        )
    computers = [d for d in devs if d.get("type") == "Computer"]
    return (computers or devs)[0]["id"]


def _player(
    method: str,
    path: str,
    *,
    params: Optional[dict] = None,
    body: Optional[dict] = None,
) -> Any:
    params = dict(params or {})
    dev = _ensure_device()
    if dev:
        params["device_id"] = dev
    return _call(method, f"/me/player{path}", params=params, body=body)


def _search(query: str, kind: str) -> Dict[str, Any]:
    res = _call("GET", "/search", params={"q": query, "type": kind, "limit": 1})
    items = [i for i in (res or {}).get(kind + "s", {}).get("items", []) if i]
    if not items:
        raise SpotifyError(f"Nothing found on Spotify for {kind} '{query}'.")
    return items[0]


def run_action(action: str, query: str = "", kind: str = "track", value: Any = None) -> str:
    """Perform one Spotify action and return a short sentence for the user."""
    if action == "now_playing":
        cur = _call("GET", "/me/player")
        if not cur or not cur.get("item"):
            return "Nothing is playing right now."
        state = "Playing" if cur.get("is_playing") else "Paused"
        dev = (cur.get("device") or {}).get("name", "an unknown device")
        return f"{state}: {_fmt_track(cur['item'])} on {dev}."
    if action == "play":
        if not query:
            _player("PUT", "/play")
            return "Resumed playback."
        kind = kind if kind in _KINDS else "track"
        item = _search(query, kind)
        if kind == "track":
            _player("PUT", "/play", body={"uris": [item["uri"]]})
            return f"Playing {_fmt_track(item)}."
        _player("PUT", "/play", body={"context_uri": item["uri"]})
        return f"Playing {kind} {item.get('name')}."
    if action == "pause":
        _player("PUT", "/pause")
        return "Paused."
    if action == "next":
        _player("POST", "/next")
        return "Skipped to the next track."
    if action == "previous":
        _player("POST", "/previous")
        return "Went back to the previous track."
    if action == "volume":
        vol = max(0, min(100, int(value if value is not None else 50)))
        _player("PUT", "/volume", params={"volume_percent": vol})
        return f"Volume set to {vol}%."
    if action == "shuffle":
        on = str(value).lower() not in ("false", "off", "0", "no")
        _player("PUT", "/shuffle", params={"state": "true" if on else "false"})
        return f"Shuffle {'on' if on else 'off'}."
    if action == "queue":
        if not query:
            raise SpotifyError("Say which song to add to the queue.")
        item = _search(query, "track")
        _player("POST", "/queue", params={"uri": item["uri"]})
        return f"Added {_fmt_track(item)} to the queue."
    if action == "devices":
        devs = _devices()
        if not devs:
            return "No Spotify devices are online."
        return "\n".join(
            f"{d['name']} ({d['type']}){' - active' if d.get('is_active') else ''}"
            for d in devs
        )
    if action == "transfer":
        name = (query or "").lower()
        match = [d for d in _devices() if name and name in d["name"].lower()]
        if not match:
            raise SpotifyError(f"No Spotify device matching '{query}'.")
        _call("PUT", "/me/player", body={"device_ids": [match[0]["id"]], "play": True})
        return f"Moved playback to {match[0]['name']}."
    if action == "recent":
        limit = max(1, min(50, int(value or 10)))
        res = _call("GET", "/me/player/recently-played", params={"limit": limit})
        items = (res or {}).get("items", [])
        return "\n".join(_fmt_track(i["track"]) for i in items) or "No recent plays."
    raise SpotifyError(f"Unknown Spotify action '{action}'.")


@ToolRegistry.register(_TOOL_NAME)
class SpotifyTool(BaseTool):
    """Play, pause, skip, search and queue music on the user's Spotify."""

    tool_id = _TOOL_NAME
    is_local = False

    @property
    def spec(self) -> ToolSpec:
        return ToolSpec(
            name=_TOOL_NAME,
            description=(
                "Control the user's Spotify: say what is playing, play a song, "
                "artist, album or playlist, pause, skip, go back, set volume, "
                "shuffle, add to queue, list or switch devices, recent plays."
            ),
            parameters={
                "type": "object",
                "properties": {
                    "action": {
                        "type": "string",
                        "enum": list(_ACTIONS),
                        "description": "What to do. 'play' with no query resumes.",
                    },
                    "query": {
                        "type": "string",
                        "description": (
                            "What to play or queue, e.g. 'Coldplay Yellow', or the "
                            "device name for 'transfer'."
                        ),
                    },
                    "kind": {
                        "type": "string",
                        "enum": list(_KINDS),
                        "description": "What the query names. Default track.",
                    },
                    "value": {
                        "type": ["integer", "boolean"],
                        "description": (
                            "Volume percent (0-100), shuffle on/off, or how many "
                            "recent plays to list."
                        ),
                    },
                },
                "required": ["action"],
            },
            category="media",
            metadata={"connector": "spotify"},
        )

    def execute(self, **params: Any) -> ToolResult:
        action = str(params.get("action", "")).strip()
        try:
            text = run_action(
                action,
                query=str(params.get("query", "") or "").strip(),
                kind=str(params.get("kind", "track") or "track"),
                value=params.get("value"),
            )
            return ToolResult(tool_name=_TOOL_NAME, content=text, success=True)
        except SpotifyError as exc:
            return ToolResult(tool_name=_TOOL_NAME, content=str(exc), success=False)
        except httpx.HTTPError as exc:
            return ToolResult(
                tool_name=_TOOL_NAME,
                content=f"Could not reach Spotify: {exc}",
                success=False,
            )


__all__ = ["SpotifyTool", "run_action"]
