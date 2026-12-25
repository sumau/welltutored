import os
import subprocess
import sys

import pytest

DOCS_PAGES = ["/api/docs", "/api/openapi.json", "/redoc", "/docs/oauth2-redirect"]
PRINT_STATUSES = f"""
from fastapi.testclient import TestClient
from app.main import app
print(*[TestClient(app).get(path).status_code for path in {DOCS_PAGES}])
"""


@pytest.mark.parametrize(
    ("public_origin", "statuses"),
    [("", "200 200 404 200"), ("http://testserver", "404 404 404 404")],
)
def test_the_api_docs_are_only_served_locally(public_origin: str, statuses: str) -> None:
    # A new process, because the app decides when it is created.
    settings = {
        "CLERK_SECRET_KEY": "sk_test_placeholder",
        "PUBLIC_ORIGIN": public_origin,
        "TRUSTED_ORIGINS": "http://testserver",
    }
    printed = subprocess.run(
        [sys.executable, "-c", PRINT_STATUSES],
        env=os.environ | settings,
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    assert printed.splitlines()[-1] == statuses
