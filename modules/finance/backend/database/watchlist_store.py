"""Per-user watchlist storage (Supabase PostgreSQL).

One row per user holding the ordered list of tickers. A missing row means the
user has never saved a watchlist (the UI then seeds one); an empty list means
they cleared it on purpose.
"""

from __future__ import annotations

import json
import logging
from typing import List, Optional

from sqlalchemy import text

from config import DATABASE_URL, USE_SQLITE_FALLBACK
from database.chat_store import _get_engine

logger = logging.getLogger(__name__)

MAX_TICKERS = 500

_schema_ready = False


def is_db_available() -> bool:
    return bool(DATABASE_URL) and not USE_SQLITE_FALLBACK


def ensure_schema() -> bool:
    """Create the user_watchlists table if it is missing."""
    global _schema_ready
    if _schema_ready or not is_db_available():
        return _schema_ready
    try:
        with _get_engine().connect() as conn:
            conn.execute(
                text("""
                    CREATE TABLE IF NOT EXISTS user_watchlists (
                        user_id    UUID PRIMARY KEY,
                        tickers    JSONB       NOT NULL DEFAULT '[]'::jsonb,
                        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    )
                """)
            )
            conn.commit()
        _schema_ready = True
        return True
    except Exception as exc:
        logger.warning("[WATCHLIST_STORE] ensure_schema failed: %s", exc)
        return False


def clean_tickers(tickers: List[str]) -> List[str]:
    """Upper-case, trim, drop blanks and duplicates (keeping order), cap the length."""
    seen: set[str] = set()
    out: List[str] = []
    for raw in tickers:
        t = str(raw).strip().upper()
        if not t or len(t) > 15 or t in seen:
            continue
        seen.add(t)
        out.append(t)
        if len(out) >= MAX_TICKERS:
            break
    return out


def get_tickers(user_id: str) -> Optional[List[str]]:
    """The user's saved tickers, or None if they have never saved a watchlist."""
    with _get_engine().connect() as conn:
        row = conn.execute(
            text("SELECT tickers FROM user_watchlists WHERE user_id = :u"),
            {"u": user_id},
        ).first()
    if row is None:
        return None
    value = row[0]
    if isinstance(value, str):
        value = json.loads(value)
    return clean_tickers(value or [])


def save_tickers(user_id: str, tickers: List[str]) -> List[str]:
    cleaned = clean_tickers(tickers)
    with _get_engine().connect() as conn:
        conn.execute(
            text("""
                INSERT INTO user_watchlists (user_id, tickers, updated_at)
                VALUES (:u, CAST(:t AS jsonb), NOW())
                ON CONFLICT (user_id)
                DO UPDATE SET tickers = EXCLUDED.tickers, updated_at = NOW()
            """),
            {"u": user_id, "t": json.dumps(cleaned)},
        )
        conn.commit()
    return cleaned
