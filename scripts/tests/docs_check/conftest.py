from pathlib import Path

import pytest


@pytest.fixture
def repository(tmp_path: Path) -> Path:
    """A small repository to check references against."""
    files = {
        "README.md": "# Example\n\nFor whoever tries this check.\n",
        "docs/pipeline.md": "# Pipeline\n\nFor whoever ships a change.\n\n## Overview\n",
        "docs/first-deploy.md": "# First deploy\n\nFor the owner.\n\n## Promote the first owner\n",
        "docs/configuration.md": "# Configuration\n\nFor whoever changes `PORT`.\n",
        "frontend/package.json": '{"scripts": {"build": "echo build"}}',
        "scripts/docs_check.py": "",
        "scripts/smoke/hostnames.py": "",
        "scripts/report/__main__.py": "",
        "backend/scripts/seed.py": "",
    }
    for name, text in files.items():
        path = tmp_path / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
    return tmp_path
