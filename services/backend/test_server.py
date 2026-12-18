"""Tests for the backend service. Run: .venv/bin/python -m unittest -v   (from services/backend)"""
import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

import server

APP, CONSOLE, OTHER = "http://localhost:8771", "http://localhost:8772", "http://evil.example"


class BackendTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.data = os.path.join(self.dir.name, "state.json")
        self.start()

    def start(self):
        self.httpd = server.serve(0, self.data, [APP, CONSOLE])
        self.base = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def stop(self):
        self.httpd.shutdown()
        self.httpd.server_close()

    def tearDown(self):
        self.stop()
        self.dir.cleanup()

    def call(self, method, path, body=None, headers=None):
        req = urllib.request.Request(self.base + path, data=body.encode() if body is not None else None, method=method, headers=headers or {})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, r.read().decode(), r.headers
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode(), e.headers

    def test_health(self):
        code, body, _ = self.call("GET", "/health")
        self.assertEqual(code, 200)
        self.assertTrue(json.loads(body)["ok"])

    def test_missing_document_is_empty_with_version_zero(self):
        code, body, h = self.call("GET", "/v1/kv/nothing")
        self.assertEqual((code, body, h["ETag"]), (204, "", "0"))

    def test_write_then_read_returns_same_text_and_version(self):
        code, body, h = self.call("PUT", "/v1/kv/doc", '{"a":"₹1"}')
        self.assertEqual((code, json.loads(body)["ver"], h["ETag"]), (200, 1, "1"))
        code, body, h = self.call("GET", "/v1/kv/doc")
        self.assertEqual((code, body, h["ETag"]), (200, '{"a":"₹1"}', "1"))

    def test_unchanged_read_is_304(self):
        self.call("PUT", "/v1/kv/doc", "x")
        self.assertEqual(self.call("GET", "/v1/kv/doc", headers={"If-None-Match": "1"})[0], 304)
        self.assertEqual(self.call("GET", "/v1/kv/doc", headers={"If-None-Match": "0"})[0], 200)

    def test_stale_write_is_refused_and_nothing_is_overwritten(self):
        self.call("PUT", "/v1/kv/doc", "first", {"If-Match": "0"})
        self.call("PUT", "/v1/kv/doc", "second", {"If-Match": "1"})
        code, body, _ = self.call("PUT", "/v1/kv/doc", "late", {"If-Match": "1"})
        self.assertEqual((code, json.loads(body)["ver"]), (409, 2))
        self.assertEqual(self.call("GET", "/v1/kv/doc")[1], "second")

    def test_first_write_with_if_match_zero_only_succeeds_once(self):
        self.assertEqual(self.call("PUT", "/v1/kv/doc", "a", {"If-Match": "0"})[0], 200)
        self.assertEqual(self.call("PUT", "/v1/kv/doc", "b", {"If-Match": "0"})[0], 409)

    def test_write_without_if_match_always_wins(self):
        self.call("PUT", "/v1/kv/doc", "a")
        self.assertEqual(self.call("PUT", "/v1/kv/doc", "b")[0], 200)
        self.assertEqual(self.call("GET", "/v1/kv/doc")[1], "b")

    def test_versions_list_changes_on_write(self):
        self.call("PUT", "/v1/kv/a", "1")
        self.call("PUT", "/v1/kv/a", "2")
        self.call("PUT", "/v1/kv/b", "1")
        self.assertEqual(json.loads(self.call("GET", "/v1/ver")[1]), {"a": 2, "b": 1})

    def test_delete(self):
        self.call("PUT", "/v1/kv/doc", "x")
        self.assertEqual(self.call("DELETE", "/v1/kv/doc")[0], 204)
        self.assertEqual(self.call("GET", "/v1/kv/doc")[0], 204)

    def test_data_survives_a_restart(self):
        self.call("PUT", "/v1/kv/doc", "kept")
        self.call("PUT", "/v1/kv/doc", "kept twice")
        self.stop()
        self.start()
        code, body, h = self.call("GET", "/v1/kv/doc")
        self.assertEqual((code, body, h["ETag"]), (200, "kept twice", "2"))

    def test_damaged_data_file_starts_empty(self):
        self.stop()
        with open(self.data, "w") as f:
            f.write("{not json")
        self.start()
        self.assertEqual(json.loads(self.call("GET", "/v1/ver")[1]), {})

    def test_allowed_origin_gets_cors_headers(self):
        for origin in (APP, CONSOLE):
            h = self.call("GET", "/health", headers={"Origin": origin})[2]
            self.assertEqual(h["Access-Control-Allow-Origin"], origin)
            self.assertIn("ETag", h["Access-Control-Expose-Headers"])

    def test_preflight_for_allowed_origin(self):
        code, _, h = self.call("OPTIONS", "/v1/kv/doc", headers={"Origin": APP, "Access-Control-Request-Method": "PUT"})
        self.assertEqual(code, 204)
        self.assertIn("PUT", h["Access-Control-Allow-Methods"])
        self.assertIn("If-Match", h["Access-Control-Allow-Headers"])

    def test_other_origin_is_refused_for_reads_and_writes(self):
        self.call("PUT", "/v1/kv/doc", "secret")
        for method, body in (("GET", None), ("PUT", "x"), ("DELETE", None), ("OPTIONS", None)):
            code, _, h = self.call(method, "/v1/kv/doc", body, {"Origin": OTHER})
            self.assertEqual(code, 403, method)
            self.assertIsNone(h["Access-Control-Allow-Origin"])
        self.assertEqual(self.call("GET", "/v1/kv/doc")[1], "secret")

    def test_bad_key_and_unknown_path(self):
        self.assertEqual(self.call("GET", "/v1/kv/..%2Fetc")[0], 404)
        self.assertEqual(self.call("PUT", "/v1/kv/a/b", "x")[0], 404)
        self.assertEqual(self.call("GET", "/elsewhere")[0], 404)

    def test_oversized_body_is_refused(self):
        req = urllib.request.Request(self.base + "/v1/kv/doc", data=b"x", method="PUT", headers={"Content-Length": str(server.MAX_BODY + 1)})
        try:
            urllib.request.urlopen(req)
            self.fail("expected 413")
        except urllib.error.HTTPError as e:
            self.assertEqual(e.code, 413)
        except (ConnectionError, urllib.error.URLError):
            pass  # server closed the connection after refusing

    def test_parallel_writers_never_lose_an_update(self):
        self.call("PUT", "/v1/kv/n", "0")
        def bump():
            for _ in range(25):
                while True:
                    _, body, h = self.call("GET", "/v1/kv/n")
                    if self.call("PUT", "/v1/kv/n", str(int(body) + 1), {"If-Match": h["ETag"]})[0] == 200:
                        break
        ts = [threading.Thread(target=bump) for _ in range(4)]
        [t.start() for t in ts]
        [t.join() for t in ts]
        self.assertEqual(self.call("GET", "/v1/kv/n")[1], "100")


if __name__ == "__main__":
    unittest.main()
