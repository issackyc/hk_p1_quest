#!/usr/bin/env python3
"""Main HTTP & REST API server for HK P.1 Quest Academy (小一奇幻學園).

Zero external dependencies required — uses Python's built-in http.server + sqlite3.
Supports multiple tablets/iPads connecting concurrently over local Wi-Fi.
"""

import json
import mimetypes
import os
import socket
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from backend.db import DATA_DIR, init_db
from backend.routes import handle_api_request
from backend.tts import get_tts_mp3

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")


def get_lan_ip() -> str:
    """Best-effort detection of LAN Wi-Fi IP for iPad/tablet access."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


class QuestRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    def end_headers(self):
        # Ensure fresh JS/HTML during active updates
        path = getattr(self, "path", "")
        if path.startswith("/api/tts"):
            self.send_header("Cache-Control", "public, max-age=86400")
        elif path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _extract_token(self) -> str:
        auth_header = self.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            return auth_header[7:].strip()
        return ""

    def _handle_api(self, method: str):
        parsed = urlparse(self.path)
        body = {}
        if method in ("POST", "PUT", "PATCH"):
            length = int(self.headers.get("Content-Length", "0") or "0")
            if length > 0:
                raw = self.rfile.read(length)
                try:
                    body = json.loads(raw.decode("utf-8"))
                except Exception:
                    body = {}

        query_params = {k: v[0] for k, v in parse_qs(parsed.query).items() if v}
        status, payload = handle_api_request(method, parsed.path, body, self._extract_token(), query_params)
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/avatars/"):
            fname = os.path.basename(parsed.path[len("/api/avatars/"):])
            if not fname or any(c not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_.-" for c in fname):
                self.send_error(400, "Invalid avatar filename")
                return
            fpath = os.path.join(DATA_DIR, "avatars", fname)
            if not os.path.isfile(fpath):
                self.send_error(404, "Avatar not found")
                return
            ext = os.path.splitext(fname)[1].lower()
            ctype = "image/png" if ext == ".png" else "image/webp" if ext == ".webp" else "image/jpeg"
            with open(fpath, "rb") as f:
                raw = f.read()
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "public, max-age=86400")
            self.end_headers()
            self.wfile.write(raw)
            return
        if parsed.path == "/api/tts":
            q = parse_qs(parsed.query)
            text = (q.get("text") or [""])[0]
            lang = (q.get("lang") or ["zh-HK"])[0]
            mp3 = get_tts_mp3(text, lang)
            if not mp3:
                self.send_response(503)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(b'{"error":"tts_unavailable"}')
                return
            total = len(mp3)
            range_header = self.headers.get("Range")
            if range_header and range_header.startswith("bytes="):
                try:
                    spec = range_header[6:].split(",")[0].strip()
                    start_s, end_s = spec.split("-", 1)
                    start = int(start_s) if start_s else 0
                    end = int(end_s) if end_s else total - 1
                    start = max(0, min(start, total - 1))
                    end = max(start, min(end, total - 1))
                    chunk = mp3[start : end + 1]
                    self.send_response(206)
                    self.send_header("Content-Type", "audio/mpeg")
                    self.send_header("Accept-Ranges", "bytes")
                    self.send_header("Content-Range", f"bytes {start}-{end}/{total}")
                    self.send_header("Content-Length", str(len(chunk)))
                    self.end_headers()
                    self.wfile.write(chunk)
                    return
                except Exception:
                    pass
            self.send_response(200)
            self.send_header("Content-Type", "audio/mpeg")
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(total))
            self.end_headers()
            self.wfile.write(mp3)
            return
        if self.path.startswith("/api/"):
            self._handle_api("GET")
            return
        if parsed.path in ("/", ""):
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith("/api/"):
            self._handle_api("POST")
            return
        self.send_error(405, "Method Not Allowed")

    def log_message(self, fmt, *args):
        # Clean concise console output
        sys.stdout.write(f"[HK-P1-Quest] {self.address_string()} - {fmt % args}\n")
        sys.stdout.flush()


def main():
    port = int(os.environ.get("PORT", "8080"))
    host = os.environ.get("HOST", "0.0.0.0")
    init_db()

    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("text/css", ".css")

    server = ThreadingHTTPServer((host, port), QuestRequestHandler)
    lan_ip = get_lan_ip()
    print("=" * 62)
    print("🌈 小一奇幻學園 (HK P.1 Quest Academy) 伺服器已啟動！")
    print(f"👉 本機電腦瀏覽器打開: http://localhost:{port}")
    print(f"👉 同一個 Wi-Fi 下的 iPad / 平板打開: http://{lan_ip}:{port}")
    print("🔐 學生預設 PIN 碼: 1234")
    print("🔐 超級管理員帳號: admin   | 密碼: admin123")
    print("🔐 老師協作員帳號: teacher | 密碼: teacher123")
    print("=" * 62)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n伺服器已安全關閉。")
        server.server_close()


if __name__ == "__main__":
    main()
