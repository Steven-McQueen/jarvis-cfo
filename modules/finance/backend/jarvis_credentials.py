"""Read finance API keys from OpenJarvis's credentials store.

Jarvis CFO keeps every key in one place: Jarvis Settings > Finance writes them
to credentials.toml under [finance]. Keys found there override backend/.env,
so the .env file is only a fallback for running AlphaStream on its own.
"""
from __future__ import annotations

import os
import uuid
from pathlib import Path
from typing import Dict, Optional

try:
    import tomllib
except ModuleNotFoundError:  # Python < 3.11
    import tomli as tomllib  # type: ignore[no-redef]

FINANCE_KEYS = ("FMP_API_KEY", "FINNHUB_API_KEY", "FRED_API_KEY", "NEWS_API_KEY")


def credentials_path() -> Optional[Path]:
    """Same lookup order as OpenJarvis: $OPENJARVIS_HOME, $XDG_DATA_HOME/openjarvis, ~/.openjarvis."""
    candidates = []
    if os.environ.get("OPENJARVIS_HOME"):
        candidates.append(Path(os.environ["OPENJARVIS_HOME"]).expanduser())
    if os.environ.get("XDG_DATA_HOME"):
        candidates.append(Path(os.environ["XDG_DATA_HOME"]).expanduser() / "openjarvis")
    candidates.append(Path.home() / ".openjarvis")
    for base in candidates:
        p = base / "credentials.toml"
        if p.exists():
            return p
    return None


def _home_dir() -> Path:
    """The OpenJarvis data folder this machine uses (where credentials.toml lives or would live)."""
    path = credentials_path()
    if path is not None:
        return path.parent
    if os.environ.get("OPENJARVIS_HOME"):
        return Path(os.environ["OPENJARVIS_HOME"]).expanduser()
    return Path.home() / ".openjarvis"


# Used only if the per-machine id cannot be stored.
_FALLBACK_LOCAL_USER_ID = "00000000-0000-4000-8000-00000000c0f0"


def local_user_id() -> str:
    """The user id this installation acts as when there is no sign-in.

    ``JARVIS_CFO_LOCAL_USER_ID`` wins (use it to keep data saved under an
    existing account id). Otherwise each installation gets its own random id,
    stored in ``finance-local-user`` next to credentials.toml, so two people
    who share one database each get their own watchlist and chats.
    """
    env = os.environ.get("JARVIS_CFO_LOCAL_USER_ID", "").strip()
    if env:
        return env
    file = _home_dir() / "finance-local-user"
    try:
        if file.exists():
            return str(uuid.UUID(file.read_text().strip()))
        file.parent.mkdir(parents=True, exist_ok=True)
        new_id = str(uuid.uuid4())
        file.write_text(new_id + "\n")
        return new_id
    except (OSError, ValueError):
        return _FALLBACK_LOCAL_USER_ID


def read_finance_keys() -> Dict[str, str]:
    p = credentials_path()
    if p is None:
        return {}
    try:
        with open(p, "rb") as f:
            section = tomllib.load(f).get("finance", {})
    except (OSError, ValueError):
        return {}
    return {k: str(v) for k, v in section.items() if k in FINANCE_KEYS and str(v).strip()}


def apply() -> Dict[str, str]:
    """Put Jarvis's finance keys into os.environ (overriding .env). Returns what was applied."""
    keys = read_finance_keys()
    os.environ.update(keys)
    return keys


def mtime() -> float:
    p = credentials_path()
    try:
        return p.stat().st_mtime if p else 0.0
    except OSError:
        return 0.0


def cloud_key(name: str) -> str:
    """A cloud-model key saved in Jarvis Settings, read fresh on every call.

    Order: backend/.env (which Settings writes), credentials.toml
    [cloud_models], cloud-keys.env (older setups), then the process
    environment. Files are read on each call, so a key saved while the
    backend is running works without a restart.
    """
    # backend/.env comes first: Settings writes there, and a hand edit of the
    # file also takes effect without a restart.
    try:
        from dotenv import dotenv_values

        value = str(dotenv_values(Path(__file__).parent / ".env").get(name) or "").strip()
        if value:
            return value
    except (ImportError, OSError):
        pass
    # Settings also keeps a copy in credentials.toml [cloud_models].
    path = credentials_path()
    if path is not None:
        try:
            with open(path, "rb") as f:
                value = str(tomllib.load(f).get("cloud_models", {}).get(name, "")).strip()
            if value:
                return value
        except (OSError, ValueError):
            pass
    file = _home_dir() / "cloud-keys.env"
    try:
        for raw in file.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            value = value.strip().strip("\"'")
            if key.strip() == name and value:
                return value
    except OSError:
        pass
    return os.environ.get(name, "")
