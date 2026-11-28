"""Jarvis CFO: the Finance app routes (/finance-app, /finance-api)."""

from __future__ import annotations

import pytest

fastapi = pytest.importorskip("fastapi")
from fastapi.testclient import TestClient  # noqa: E402

from openjarvis.server.finance_mount import mount_finance  # noqa: E402
from openjarvis.server.middleware import create_security_middleware  # noqa: E402


@pytest.fixture
def client(tmp_path, monkeypatch):
    (tmp_path / "index.html").write_text("<html>finance</html>")
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "app.js").write_text("js")
    monkeypatch.setenv("JARVIS_CFO_FINANCE_DIST", str(tmp_path))
    monkeypatch.setenv("JARVIS_CFO_FINANCE_BACKEND", "http://127.0.0.1:9")
    app = fastapi.FastAPI()
    mount_finance(app)
    app.add_middleware(create_security_middleware())
    return TestClient(app)


def test_serves_index_for_app_routes(client):
    for path in ("/finance-app", "/finance-app/", "/finance-app/screener"):
        r = client.get(path)
        assert r.status_code == 200
        assert "finance" in r.text


def test_serves_assets(client):
    r = client.get("/finance-app/assets/app.js")
    assert r.status_code == 200 and r.text == "js"


def test_finance_pages_may_be_framed_by_jarvis(client):
    r = client.get("/finance-app/")
    assert r.headers["x-frame-options"] == "SAMEORIGIN"
    assert "frame-ancestors 'self'" in r.headers["content-security-policy"]


def test_backend_down_returns_502(client):
    r = client.get("/finance-api/api/stocks")
    assert r.status_code == 502


def test_missing_build_shows_help(tmp_path, monkeypatch):
    monkeypatch.setenv("JARVIS_CFO_FINANCE_DIST", str(tmp_path / "nope"))
    app = fastapi.FastAPI()
    mount_finance(app)
    r = TestClient(app).get("/finance-app/")
    assert r.status_code == 200 and "not built yet" in r.text
