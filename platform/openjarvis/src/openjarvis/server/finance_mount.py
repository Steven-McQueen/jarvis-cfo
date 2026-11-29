"""Jarvis CFO: serve the AlphaStream finance app inside the Jarvis server.

- ``/finance-app/...`` serves the AlphaStream UI build (built with
  ``npm run build:jarvis`` in ``modules/finance/ui``), so the Finance page in
  the Jarvis sidebar loads it from the same address as Jarvis itself. That
  also makes it reachable from a phone through the same host and port.
- ``/finance-api/...`` forwards to the AlphaStream backend
  (``JARVIS_CFO_FINANCE_BACKEND``, default ``http://127.0.0.1:8001``).

Paths can be overridden with ``JARVIS_CFO_FINANCE_DIST``.
"""

from __future__ import annotations

import logging
import os
import pathlib
import httpx
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, HTMLResponse, Response, StreamingResponse

logger = logging.getLogger(__name__)

FINANCE_PREFIX = "/finance-app"
FINANCE_API_PREFIX = "/finance-api"

# Headers that must not be copied between the two hops.
_HOP_HEADERS = {
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailers",
    "transfer-encoding",
    "upgrade",
    "host",
    "content-length",
    "content-encoding",
}


def _default_dist() -> pathlib.Path:
    # platform/openjarvis/src/openjarvis/server/finance_mount.py -> repo root
    repo_root = pathlib.Path(__file__).resolve().parents[5]
    return repo_root / "modules" / "finance" / "ui" / "dist"


def finance_dist_dir() -> pathlib.Path:
    env = os.environ.get("JARVIS_CFO_FINANCE_DIST", "").strip()
    return pathlib.Path(env).expanduser() if env else _default_dist()


def finance_backend_url() -> str:
    return os.environ.get(
        "JARVIS_CFO_FINANCE_BACKEND", "http://127.0.0.1:8001"
    ).rstrip("/")


_NOT_BUILT = """<!doctype html><html><head><meta charset="utf-8">
<title>Finance</title></head>
<body style="font-family:Inter,system-ui,sans-serif;padding:32px;color:#888">
<h2>The Finance app is not built yet</h2>
<p>Run <code>scripts\\setup-finance.ps1</code> in the AlphaStream Intelligence folder, or
<code>npm run build:jarvis</code> in <code>modules/finance/ui</code>,
then reload this page.</p></body></html>"""


def mount_finance(app: FastAPI) -> None:
    """Register the finance routes. Call before the SPA catch-all route."""
    @app.api_route(
        FINANCE_API_PREFIX + "/{path:path}",
        methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        include_in_schema=False,
    )
    async def finance_api_proxy(path: str, request: Request) -> Response:
        url = f"{finance_backend_url()}/{path}"
        headers = {
            k: v for k, v in request.headers.items() if k.lower() not in _HOP_HEADERS
        }
        # Jarvis CFO: chat answers are a stream (text/event-stream) and a local
        # model can take minutes, so streams are passed through as they arrive,
        # with a long read timeout, instead of being buffered.
        client = httpx.AsyncClient(timeout=httpx.Timeout(120.0, read=900.0))
        try:
            upstream = await client.send(
                client.build_request(
                    request.method,
                    url,
                    params=request.query_params,
                    headers=headers,
                    content=await request.body(),
                ),
                stream=True,
            )
        except httpx.HTTPError as exc:
            await client.aclose()
            logger.warning("Finance backend unreachable at %s: %s", url, exc)
            return Response(
                content='{"detail": "The finance backend is not running."}',
                status_code=502,
                media_type="application/json",
            )
        out_headers = {
            k: v
            for k, v in upstream.headers.items()
            if k.lower() not in _HOP_HEADERS
        }
        if upstream.headers.get("content-type", "").startswith("text/event-stream"):
            async def relay():
                try:
                    async for chunk in upstream.aiter_raw():
                        yield chunk
                finally:
                    await upstream.aclose()
                    await client.aclose()

            return StreamingResponse(relay(), status_code=upstream.status_code, headers=out_headers)
        try:
            content = await upstream.aread()
        finally:
            await upstream.aclose()
            await client.aclose()
        return Response(
            content=content,
            status_code=upstream.status_code,
            headers=out_headers,
        )

    @app.get(FINANCE_PREFIX, include_in_schema=False)
    @app.get(FINANCE_PREFIX + "/{full_path:path}", include_in_schema=False)
    async def finance_app(full_path: str = "") -> Response:
        dist = finance_dist_dir()
        index = dist / "index.html"
        if not index.is_file():
            return HTMLResponse(_NOT_BUILT)
        if full_path:
            candidate = (dist / full_path).resolve()
            if candidate.is_relative_to(dist.resolve()) and candidate.is_file():
                return FileResponse(candidate)
        return FileResponse(index, headers={"Cache-Control": "no-cache"})


__all__ = ["mount_finance", "FINANCE_PREFIX", "FINANCE_API_PREFIX"]
