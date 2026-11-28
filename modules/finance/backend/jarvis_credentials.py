"""Read finance API keys from OpenJarvis's credentials store.

Jarvis CFO keeps every key in one place: Jarvis Settings > Finance writes them
to credentials.toml under [finance]. Keys found there override backend/.env,
so the .env file is only a fallback for running AlphaStream on its own.
"""
from __future__ import annotations

import os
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
