"""Jarvis CFO: spotify tool behaviour without a real Spotify account."""

from __future__ import annotations

from openjarvis.tools import spotify_control
from openjarvis.tools.spotify_control import SpotifyTool


def test_registered_with_actions():
    tool = SpotifyTool()
    assert "play" in tool.spec.parameters["properties"]["action"]["enum"]


def test_not_connected_message(monkeypatch):
    monkeypatch.setattr(
        "openjarvis.connectors.oauth.load_tokens", lambda path: None
    )
    result = SpotifyTool().execute(action="now_playing")
    assert not result.success
    assert "Data Sources" in result.content


def test_play_searches_then_plays(monkeypatch):
    calls = []

    def fake_call(method, path, *, params=None, body=None):
        calls.append((method, path, params, body))
        if path == "/me/player/devices":
            return {"devices": [{"id": "d1", "name": "PC", "type": "Computer", "is_active": True}]}
        if path == "/search":
            return {"tracks": {"items": [{"uri": "spotify:track:1", "name": "Yellow", "artists": [{"name": "Coldplay"}]}]}}
        return None

    monkeypatch.setattr(spotify_control, "_call", fake_call)
    text = spotify_control.run_action("play", query="Coldplay Yellow")
    assert text == "Playing Yellow by Coldplay."
    assert ("PUT", "/me/player/play", {}, {"uris": ["spotify:track:1"]}) in calls
