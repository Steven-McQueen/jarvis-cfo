"""One-time Spotify sign-in. Opens the browser; you log in to Spotify yourself.

Run with the Spotify venv:  .venv\\Scripts\\python mcp\\sign_in.py
"""
from __future__ import annotations

import secrets
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlencode, urlparse

sys.path.insert(0, __import__("os").path.dirname(__file__))
import spotify_api as sp  # noqa: E402

result: dict = {}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):  # noqa: N802
        q = parse_qs(urlparse(self.path).query)
        result.update({k: v[0] for k, v in q.items()})
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        msg = "Spotify is connected. You can close this tab." if "code" in q else "Sign-in failed. You can close this tab."
        self.wfile.write(f"<html><body style='font-family:sans-serif'><h2>{msg}</h2></body></html>".encode())
        threading.Thread(target=self.server.shutdown, daemon=True).start()

    def log_message(self, *args):
        pass


def main() -> None:
    verifier, challenge = sp.make_pkce()
    state = secrets.token_urlsafe(16)
    url = sp.AUTH_URL + "?" + urlencode({
        "client_id": sp.client_id(),
        "response_type": "code",
        "redirect_uri": sp.redirect_uri(),
        "code_challenge_method": "S256",
        "code_challenge": challenge,
        "scope": " ".join(sp.SCOPES),
        "state": state,
    })
    u = urlparse(sp.redirect_uri())
    server = HTTPServer((u.hostname or "127.0.0.1", u.port or 8888), Handler)
    print("Opening Spotify sign-in in your browser...")
    webbrowser.open(url)
    server.serve_forever()
    if result.get("state") != state or "code" not in result:
        sys.exit(f"Sign-in failed: {result.get('error', 'no code returned')}")
    sp.exchange_code(result["code"], verifier)
    me = sp.call("GET", "/me")
    print(f"Signed in as {me.get('display_name') or me.get('id')}. Tokens saved to {sp.TOKEN_PATH}")


if __name__ == "__main__":
    main()
