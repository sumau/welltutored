"""What more than one file of the Docs Check uses."""

import re
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).parents[2]


@dataclass(frozen=True)
class Reference:
    """Something a file names, such as a link or a command, and where it names it."""

    file: str
    line: int
    name: str

    @property
    def location(self) -> str:
        return f"{self.file}:{self.line}"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def line_number_at(text: str, index: int) -> int:
    return text.count("\n", 0, index) + 1


def extension_of(path: str) -> str:
    match = re.search(r"[^/]\.([a-z][a-z0-9]*)$", path, re.IGNORECASE)
    return match[1].lower() if match else ""
