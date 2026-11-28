"""Spotify Web API client with PKCE sign-in and local token storage.

Only the app's Client ID is needed (PKCE), so no client secret is stored.
Settings come from modules/spotify/.env:
    SPOTIFY_CLIENT_ID=...
    SPOTIFY_REDIRECT_URI=http://127.0.0.1:8888/callback   (optional)
Tokens are saved to ~/.openjarvis/connectors/spotify-control.json.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import secrets
import time
from pathlib import Path
from typing import Any, Dict, Optional

import httpx

MODULE_DIR = Path(__file__).resolve().parents[1]
TOKEN_PATH = Path.home() / ".openjarvis" / "connectors" / "spotify-control.json"
AUTH_URL = "https://accounts.spotify.com/authorize"
TOKEN_URL = "https://accounts.spotify.com/api/token"
API = "https://api.spotify.com/v1"
SCOPES = [
    "user-read-playback-state",
    "user-modify-playback-state",
    "user-read-currently-playing",
    "user-read-recently-played",
    "playlist-read-private",
    "user-library-read",
]


def _load_env() -> None:
    env = MODULE_DIR / ".env"
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"'))


_load_env()


def client_id() -> str:
    cid = os.environ.get("SPOTIFY_CLIENT_ID", "").strip()
    if not cid:
        raise RuntimeError(
            "SPOTIFY_CLIENT_ID is not set. Put it in modules/spotify/.env "
            "(see .env.example), then run sign_in.py."
        )
    return cid


def redirect_uri() -> str:
    return os.environ.get("SPOTIFY_REDIRECT_URI", "http://127.0.0.1:8888/callback")


def make_pkce() -> tuple[str, str]:
    verifier = secrets.token_urlsafe(64)[:128]
    challenge = base64.urlsafe_b64encode(
        hashlib.sha256(verifier.encode()).digest()
    ).rstrip(b"=").decode()
    return verifier, challenge


def save_tokens(data: Dict[str, Any]) -> None:
    old = load_tokens() or {}
    if "refresh_token" not in data and "refresh_token" in old:
        data["refresh_token"] = old["refresh_token"]
    data["expires_at"] = int(time.time()) + int(data.get("expires_in", 3600)) - 60
    TOKEN_PATH.parent.mkdir(parents=True, exist_ok=True)
    TOKEN_PATH.write_text(json.dumps(data), encoding="utf-8")


def load_tokens() -> Optional[Dict[str, Any]]:
    try:
        return json.loads(TOKEN_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def exchange_code(code: str, verifier: str) -> None:
    resp = httpx.post(TOKEN_URL, data={
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": redirect_uri(),
        "client_id": client_id(),
        "code_verifier": verifier,
    }, timeout=30)
    resp.raise_for_status()
    save_tokens(resp.json())


def access_token() -> str:
    tok = load_tokens()
    if not tok or "refresh_token" not in tok:
        raise RuntimeError("Spotify is not signed in. Run modules/spotify/mcp/sign_in.py once.")
    if tok.get("expires_at", 0) > time.time():
        return tok["access_token"]
    resp = httpx.post(TOKEN_URL, data={
        "grant_type": "refresh_token",
        "refresh_token": tok["refresh_token"],
        "client_id": client_id(),
    }, timeout=30)
    resp.raise_for_status()
    save_tokens(resp.json())
    return load_tokens()["access_token"]


def call(method: str, path: str, *, params: Optional[dict] = None,
         body: Optional[dict] = None) -> Any:
    resp = httpx.request(
        method, f"{API}{path}", params=params, json=body,
        headers={"Authorization": f"Bearer {access_token()}"}, timeout=30,
    )
    if resp.status_code == 204 or not resp.content:
        return None
    if resp.status_code >= 400:
        try:
            msg = resp.json().get("error", {}).get("message", resp.text)
        except ValueError:
            msg = resp.text
        raise RuntimeError(f"Spotify API {resp.status_code}: {msg}")
    return resp.json()
