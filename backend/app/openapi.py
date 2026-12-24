"""Writes the API contract, openapi.json, from the routes and schemas.

Run it after changing either: `uv run python -m app.openapi`. The frontend's hooks
are generated from the file (docs/api-contract.md).
"""

import json
from pathlib import Path

from app.main import app

CONTRACT = Path(__file__).parent.parent / "openapi.json"


def contract() -> str:
    return json.dumps(app.openapi(), indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    CONTRACT.write_text(contract())
