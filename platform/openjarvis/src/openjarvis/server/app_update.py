"""Jarvis CFO: in-app update check for AlphaStream Intelligence.

``GET /v1/app-update`` reports the installed version and the newest GitHub
release. ``POST /v1/app-update/apply`` starts ``scripts/update.ps1`` detached
(Windows), which swaps the program files in place and restarts the app; the
user's configuration, keys, models and data are not touched.
"""

from __future__ import annotations

import json
import logging
import os
import pathlib
import re
import subprocess
import sys
import time
import urllib.request

from fastapi import APIRouter, HTTPException, Request

logger = logging.getLogger(__name__)

REPO = os.environ.get("JARVIS_CFO_UPDATE_REPO", "Steven-McQueen/jarvis-cfo")
_CACHE: dict = {"at": 0.0, "data": None}
_TTL = 3600.0


def _root() -> pathlib.Path:
    # platform/openjarvis/src/openjarvis/server/app_update.py -> repo / install root
    return pathlib.Path(__file__).resolve().parents[5]


def _ver(text: str) -> tuple:
    nums = re.findall(r"\d+", text.lstrip("v").split("-")[0].split("+")[0])
    return tuple(int(n) for n in nums[:3]) + (0,) * (3 - len(nums[:3]))


def current_version() -> str:
    try:
        return (_root() / "VERSION").read_text().splitlines()[0].strip()
    except (OSError, IndexError):
        return "0.0.0"


def _latest_release() -> dict:
    now = time.time()
    if _CACHE["data"] and now - _CACHE["at"] < _TTL:
        return _CACHE["data"]
    req = urllib.request.Request(
        f"https://api.github.com/repos/{REPO}/releases/latest",
        headers={"User-Agent": "AlphaStream-Updater", "Accept": "application/vnd.github+json"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:  # noqa: S310 (fixed https URL)
        data = json.load(resp)
    _CACHE.update(at=now, data=data)
    return data


def create_app_update_router() -> APIRouter:
    router = APIRouter(prefix="/v1/app-update", tags=["app-update"])

    @router.get("")
    async def check(refresh: bool = False):
        if refresh:
            _CACHE["at"] = 0.0
        current = current_version()
        mode = "git" if (_root() / ".git").exists() else "installer"
        out = {"current": current, "latest": current, "available": False,
               "mode": mode, "url": "", "error": "",
               "can_apply": sys.platform == "win32"}
        try:
            rel = _latest_release()
            latest = str(rel.get("tag_name", "")).lstrip("v")
            out.update(latest=latest, url=rel.get("html_url", ""),
                       available=_ver(latest) > _ver(current))
        except Exception as exc:  # offline, rate limited, no release yet
            out["error"] = str(exc)
        return out

    @router.post("/apply")
    async def apply(request: Request):
        host = request.client.host if request.client else ""
        if host not in ("127.0.0.1", "::1", "localhost"):
            raise HTTPException(status_code=403, detail="Updates can only be started from this computer.")
        script = _root() / "scripts" / "update.ps1"
        if sys.platform != "win32" or not script.exists():
            raise HTTPException(status_code=501, detail="In-app update is available on Windows installs only.")
        flags = 0x00000008 | 0x00000200  # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
        subprocess.Popen(  # noqa: S603
            ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass",
             "-WindowStyle", "Hidden", "-File", str(script), "-Restart"],
            creationflags=flags, close_fds=True,
        )
        return {"status": "started"}

    return router
