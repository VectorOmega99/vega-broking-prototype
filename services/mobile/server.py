#!/usr/bin/env python3
"""Vega customer mobile app: its own site. /mobile/ shows the app in a phone frame on a computer and opens it full screen\non a phone; the app itself is at /index.html. Tells the app where the backend service is."""
import argparse
import os
import posixpath
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

NAME, PORT, DYNAMIC_ENV = "Vega mobile app", 8774, True
FILES = {"index.html", "manifest.webmanifest", "sw.js"}
DIRS = {"css", "js", "icons", "backend"}  # backend/ here is the browser-side client for the backend service


def route(parts):
    if not parts:
        return os.path.join(REPO, "mobile", "index.html")  # same page as /mobile/
    if parts[0] == "mobile":
        return os.path.join(REPO, *parts) if len(parts) > 1 else os.path.join(REPO, "mobile", "index.html")
    if (len(parts) == 1 and parts[0] in FILES) or parts[0] in DIRS:
        return os.path.join(REPO, *parts)
    return None

def env_js(a):
    return ("window.VEGA_ENV = { api: '%s', app: '%s', mobile: '%s', console: '%s', tests: '%s' };\n" % (a.api, a.app, a.mobile, a.console, a.tests)).encode()


def resolve(url_path):
    """Map a URL path to a file this site is allowed to serve, or None."""
    path = posixpath.normpath(urllib.parse.unquote(url_path.split("?", 1)[0].split("#", 1)[0]))
    parts = [p for p in path.split("/") if p and p != ".."]
    if any(p.startswith(".") for p in parts):
        return None
    return route(parts)


class Handler(SimpleHTTPRequestHandler):
    args = None

    def log_message(self, fmt, *a):
        if os.environ.get("VEGA_LOG"):
            super().log_message(fmt, *a)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        if DYNAMIC_ENV and self.path.split("?", 1)[0] == "/env.js":
            body = env_js(self.args)
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def translate_path(self, path):
        full = resolve(path)
        return full if full else os.path.join(REPO, ".does-not-exist")

    def list_directory(self, path):
        self.send_error(404)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--port", type=int, default=PORT)
    ap.add_argument("--api", default=os.environ.get("VEGA_API", "http://localhost:8770"))
    ap.add_argument("--app", default=os.environ.get("VEGA_APP", "http://localhost:8771"))
    ap.add_argument("--mobile", default=os.environ.get("VEGA_MOBILE", "http://localhost:8774"))
    ap.add_argument("--console", default=os.environ.get("VEGA_CONSOLE", "http://localhost:8772"))
    ap.add_argument("--tests", default=os.environ.get("VEGA_TESTS", "http://localhost:8773"))
    Handler.args = ap.parse_args()
    print(f"{NAME} on http://localhost:{Handler.args.port}", flush=True)
    try:
        ThreadingHTTPServer(("127.0.0.1", Handler.args.port), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
