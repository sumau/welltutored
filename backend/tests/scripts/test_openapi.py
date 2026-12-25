import subprocess
import sys

from scripts.openapi import CONTRACT

PRINT_CONTRACT = "from scripts.openapi import contract; print(contract(), end='')"


def test_the_committed_contract_matches_the_code() -> None:
    # A new process, because other tests add routes to this one's app.
    generated = subprocess.run(
        [sys.executable, "-c", PRINT_CONTRACT],
        cwd=CONTRACT.parent,
        capture_output=True,
        text=True,
        check=True,
    ).stdout

    assert CONTRACT.read_text() == generated, (
        "openapi.json is out of date. Run `uv run python -m scripts.openapi`, then regenerate "
        "the frontend's hooks (docs/api-contract.md)."
    )
