"""Local servers for the HTTP smokes' tests to check, and a way to run a smoke."""

import json
import os
import subprocess
import sys
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from scripts.docs_check.utils import ROOT


class Exchange(BaseHTTPRequestHandler):
    """One request, and the ways to answer it."""

    protocol_version = "HTTP/1.1"
    server: LocalSite

    def send(
        self,
        body: bytes,
        content_type: str = "text/html",
        status: int = 200,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def send_json(
        self, body: object, status: int = 200, headers: Mapping[str, str] | None = None
    ) -> None:
        self.send(json.dumps(body).encode(), "application/json", status, headers)

    def send_page(self) -> None:
        self.send(b"<!doctype html><title>Well Tutored</title>")

    def redirect(self, location: str, status: int = 302) -> None:
        self.send(b"", status=status, headers={"Location": location})

    def do_GET(self) -> None:
        self.server.requests.append(f"{self.command} {self.path}")
        self.server.bodies.append(self.rfile.read(int(self.headers.get("Content-Length", 0))))
        try:
            self.server.respond(self)
        except ConnectionError:  # the smoke gave up waiting
            self.close_connection = True

    do_POST = do_GET

    def log_message(self, format: str, *args: object) -> None:
        """Keeps each request out of the test output."""


type Respond = Callable[[Exchange], None]


class LocalSite(ThreadingHTTPServer):
    """A server on this machine that records each request and answers with `respond`."""

    daemon_threads = True

    def __init__(self, respond: Respond) -> None:
        super().__init__(("127.0.0.1", 0), Exchange)
        self.respond = respond
        self.requests: list[str] = []
        self.bodies: list[bytes] = []
        self.url = f"http://127.0.0.1:{self.server_address[1]}"
        # Looks often for the request to stop, so that each test ends at once.
        Thread(target=self.serve_forever, args=[0.01], daemon=True).start()


@dataclass
class SmokeResult:
    exit_code: int
    output: str
    passed: list[str] = field(init=False)
    skipped: list[str] = field(init=False)

    def __post_init__(self) -> None:
        lines = self.output.splitlines()
        self.passed = [line[4:] for line in lines if line.startswith("  ✓ ")]
        self.skipped = [line[4:] for line in lines if line.startswith("  - ")]


def run_smoke(module: str, *arguments: str, **settings: str) -> SmokeResult:
    """Runs a smoke as CI does, in a process of its own."""
    result = subprocess.run(
        [sys.executable, "-m", f"scripts.smoke.{module}", *arguments],
        cwd=ROOT,
        env=os.environ | {"PYTHONUTF8": "1"} | settings,
        capture_output=True,
        encoding="utf-8",
    )
    return SmokeResult(result.returncode, result.stdout + result.stderr)
