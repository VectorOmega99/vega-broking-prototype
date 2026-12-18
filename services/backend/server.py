#!/usr/bin/env python3
"""Vega backend service.

Holds the firm's shared record (orders, trades, ledger, tickets, audit and the rest) so that the customer
app and the internal console can run as separate sites and still see the same data.

  GET    /health            service status
  GET    /v1/ver            current version number of every document (cheap change check)
  GET    /v1/kv/<key>       read a document (204 if none yet); send If-None-Match to get 304 when unchanged
  PUT    /v1/kv/<key>       write a document; send If-Match to refuse the write if someone else wrote first (409)
  DELETE /v1/kv/<key>       remove a document

Only the origins listed in VEGA_ALLOWED_ORIGINS may call it from a browser. Standard library only.
"""
import argparse
import json
import os
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KEY_RE = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
MAX_BODY = 8 * 1024 * 1024


class Store:
    """Versioned documents, kept in memory and written to one JSON file."""

    def __init__(self, path):
        self.path, self.lock, self.docs = path, threading.Lock(), {}
        if path and os.path.exists(path):
            try:
                with open(path, encoding="utf-8") as f:
                    self.docs = json.load(f)
            except (OSError, ValueError):
                self.docs = {}

    def _flush(self):
        if not self.path:
            return
        os.makedirs(os.path.dirname(self.path), exist_ok=True)
        tmp = self.path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(self.docs, f)
        os.replace(tmp, self.path)

    def versions(self):
        with self.lock:
            return {k: d["ver"] for k, d in self.docs.items()}

    def get(self, key):
        with self.lock:
            d = self.docs.get(key)
            return (d["ver"], d["body"]) if d else (0, None)

    def put(self, key, body, if_match=None):
        """Returns (ok, version). ok is False when if_match no longer names the stored version."""
        with self.lock:
            cur = self.docs.get(key, {"ver": 0})["ver"]
            if if_match is not None and if_match != cur:
                return False, cur
            self.docs[key] = {"ver": cur + 1, "body": body}
            self._flush()
            return True, cur + 1

    def delete(self, key):
        with self.lock:
            if self.docs.pop(key, None) is not None:
                self._flush()


def make_handler(store, allowed):
    class Handler(BaseHTTPRequestHandler):
        server_version = "VegaBackend/1.0"

        def log_message(self, fmt, *args):  # quiet: version checks arrive every second
            if os.environ.get("VEGA_LOG"):
                super().log_message(fmt, *args)

        def _cors(self):
            origin = self.headers.get("Origin")
            if origin and origin in allowed:
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Vary", "Origin")
                self.send_header("Access-Control-Allow-Methods", "GET, PUT, DELETE, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Content-Type, If-Match, If-None-Match")
                self.send_header("Access-Control-Expose-Headers", "ETag")
                self.send_header("Access-Control-Max-Age", "600")

        def _send(self, code, body=b"", ctype="application/json", etag=None):
            if isinstance(body, (dict, list)):
                body = json.dumps(body).encode()
            elif isinstance(body, str):
                body = body.encode()
            self.send_response(code)
            self._cors()
            self.send_header("Cache-Control", "no-store")
            if etag is not None:
                self.send_header("ETag", str(etag))
            if code not in (204, 304):
                self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if body and code not in (204, 304):
                self.wfile.write(body)

        def _blocked(self):
            """A browser call from a site that is not on the list is refused outright."""
            origin = self.headers.get("Origin")
            if origin and origin not in allowed:
                self._send(403, {"error": "origin not allowed"})
                return True
            return False

        def _key(self):
            m = re.match(r"^/v1/kv/([^/?]+)$", self.path)
            return m.group(1) if m and KEY_RE.match(m.group(1)) else None

        @staticmethod
        def _ver(value):
            try:
                return int(value.strip('"')) if value is not None else None
            except ValueError:
                return -1

        def do_OPTIONS(self):
            if self._blocked():
                return
            self._send(204)

        def do_GET(self):
            if self._blocked():
                return
            if self.path == "/health":
                return self._send(200, {"ok": True, "service": "vega-backend", "documents": len(store.versions())})
            if self.path == "/v1/ver":
                return self._send(200, store.versions())
            key = self._key()
            if not key:
                return self._send(404, {"error": "not found"})
            ver, body = store.get(key)
            if body is None:
                return self._send(204, etag=0)  # nothing stored yet: not an error
            if self._ver(self.headers.get("If-None-Match")) == ver:
                return self._send(304, etag=ver)
            self._send(200, body, "text/plain; charset=utf-8", etag=ver)

        def do_PUT(self):
            if self._blocked():
                return
            key = self._key()
            if not key:
                return self._send(404, {"error": "not found"})
            try:
                n = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                n = -1
            if n < 0 or n > MAX_BODY:
                return self._send(413, {"error": "body too large"})
            try:
                body = self.rfile.read(n).decode("utf-8")
            except UnicodeDecodeError:
                return self._send(400, {"error": "body must be UTF-8 text"})
            ok, ver = store.put(key, body, self._ver(self.headers.get("If-Match")))
            self._send(200 if ok else 409, {"ok": ok, "ver": ver}, etag=ver)

        def do_DELETE(self):
            if self._blocked():
                return
            key = self._key()
            if not key:
                return self._send(404, {"error": "not found"})
            store.delete(key)
            self._send(204)

    return Handler


def serve(port, data, allowed, host="127.0.0.1"):
    return ThreadingHTTPServer((host, port), make_handler(Store(data), set(allowed)))


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description="Vega backend service")
    ap.add_argument("--port", type=int, default=int(os.environ.get("VEGA_BACKEND_PORT", "8770")))
    ap.add_argument("--data", default=os.environ.get("VEGA_DATA", os.path.join(here, "data", "state.json")))
    ap.add_argument("--allow", default=os.environ.get("VEGA_ALLOWED_ORIGINS", "http://localhost:8771,http://localhost:8772,http://localhost:8774"),
                    help="comma-separated browser origins that may call this service")
    a = ap.parse_args()
    httpd = serve(a.port, a.data, [o.strip() for o in a.allow.split(",") if o.strip()])
    print(f"Vega backend on http://localhost:{a.port}  (data: {a.data}; allowed: {a.allow})", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
