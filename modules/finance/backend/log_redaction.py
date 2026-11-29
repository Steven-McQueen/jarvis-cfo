"""Keep API keys out of logs.

Request URLs carry keys as query parameters (``?apikey=...``), and exceptions
from HTTP clients print those URLs. ``install()`` masks key-like query
parameters and the configured key values in everything written to stdout and
stderr, and in records passing through the logging handlers that exist now.
"""

from __future__ import annotations

import logging
import os
import re
import sys

_KEY_ENV = ("FMP_API_KEY", "FINNHUB_API_KEY", "FRED_API_KEY", "NEWS_API_KEY", "PERPLEXITY_API_KEY")
_PARAM = re.compile(r"(?i)((?:api_?key|token|access_token|key)=)[^&\s'\"]+")
_MASK = "***"


def redact(text: str) -> str:
    text = _PARAM.sub(r"\1" + _MASK, text)
    for name in _KEY_ENV:
        value = os.environ.get(name, "")
        if len(value) >= 8:
            text = text.replace(value, _MASK)
    return text


class _RedactingStream:
    def __init__(self, stream):
        self._stream = stream

    def write(self, data):
        return self._stream.write(redact(data) if isinstance(data, str) else data)

    def __getattr__(self, name):
        return getattr(self._stream, name)


class RedactingFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        # Mask the message and its arguments in place. The arguments must keep
        # their count: uvicorn's access log formats five of them itself.
        try:
            if isinstance(record.msg, str):
                record.msg = redact(record.msg)
            if isinstance(record.args, tuple):
                record.args = tuple(redact(a) if isinstance(a, str) else a for a in record.args)
            elif isinstance(record.args, dict):
                record.args = {k: redact(v) if isinstance(v, str) else v for k, v in record.args.items()}
        except Exception:
            pass
        return True


def install() -> None:
    if not isinstance(sys.stdout, _RedactingStream):
        sys.stdout = _RedactingStream(sys.stdout)
    if not isinstance(sys.stderr, _RedactingStream):
        sys.stderr = _RedactingStream(sys.stderr)
    flt = RedactingFilter()
    for name in ("", "uvicorn", "uvicorn.error", "uvicorn.access"):
        for handler in logging.getLogger(name).handlers:
            handler.addFilter(flt)
