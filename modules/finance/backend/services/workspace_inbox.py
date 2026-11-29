"""Results that scheduled jobs leave for the Workspace.

A job runs in OpenJarvis, outside the browser, so it cannot touch the user's
workspaces directly. It drops a short note here instead. The Workspace page
shows what is waiting and the user decides whether to pin it as a note.

Stored as one small JSON file next to the backend's other local data, so the
finance tool server (its own process) and the backend share it without a
database. Local-first: nothing here leaves the machine.
"""

from __future__ import annotations

import json
import os
import threading
import uuid
from datetime import datetime, timezone
from typing import Dict, List

from config import DATA_DIR

INBOX_FILE = DATA_DIR / "workspace_inbox.json"
MAX_ITEMS = 50
MAX_TITLE = 80
MAX_TEXT = 4000

_lock = threading.Lock()


def _read() -> List[Dict]:
    try:
        data = json.loads(INBOX_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (OSError, ValueError):
        return []


def _write(items: List[Dict]) -> None:
    INBOX_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = INBOX_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, INBOX_FILE)


def add_item(title: str, text: str, source: str = "scheduled job") -> Dict:
    """Queue one note. Oldest items drop out past MAX_ITEMS."""
    title = (title or "").strip()[:MAX_TITLE] or "Scheduled job result"
    text = (text or "").strip()[:MAX_TEXT]
    if not text:
        raise ValueError("text is empty")
    item = {
        "id": uuid.uuid4().hex,
        "title": title,
        "text": text,
        "source": (source or "scheduled job")[:60],
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    with _lock:
        items = _read()
        items.append(item)
        _write(items[-MAX_ITEMS:])
    return item


def list_items() -> List[Dict]:
    with _lock:
        return _read()


def remove_item(item_id: str) -> bool:
    with _lock:
        items = _read()
        kept = [i for i in items if i.get("id") != item_id]
        if len(kept) == len(items):
            return False
        _write(kept)
        return True
