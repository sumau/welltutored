from pathlib import Path

import pytest

from scripts.docs_check import __main__ as docs_check
from scripts.docs_check.__main__ import check_docs
from scripts.docs_check.utils import ROOT


def test_this_repository_passes_and_every_rule_finds_something_to_check() -> None:
    result = check_docs(ROOT)

    assert result.errors == []
    assert result.pnpm_commands
    assert result.workflow_commands
    assert result.python_modules
    assert result.links
    assert result.paths
    assert result.environment_variables
    assert result.comment_references


def test_the_command_passes_on_a_healthy_repository(
    repository: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setattr(docs_check, "ROOT", repository)

    assert docs_check.main() == 0
    assert "Documentation check passed" in capsys.readouterr().out


@pytest.mark.parametrize(
    ("file", "text", "error"),
    [
        ("docs/pipeline.md", "`pnpm run missing`", "but that script was not found in"),
        ("docs/pipeline.md", "`python -m scripts.missing`", "but that module was not found in"),
        ("docs/pipeline.md", "[gone](missing.md)", "but that path was not found."),
        ("docs/pipeline.md", "`missing.py`", "no file in the repository ends with that path."),
        ("docs/new.md", "No title.", 'a guide starts with a "# " title.'),
        (".github/workflows/ci.yml", "  run: pnpm run missing", "but that script was not found in"),
        (
            ".github/workflows/ci.yml",
            "  run: uv run python -m scripts.missing",
            "but that module was not found in",
        ),
        ("app.py", 'os.environ["MISSING"]', "but docs/configuration.md does not name it."),
        ("fly.toml", "# docs/missing.md", "but that file was not found."),
    ],
)
def test_the_command_fails_on_each_kind_of_breakage(
    repository: Path,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    file: str,
    text: str,
    error: str,
) -> None:
    path = repository / file
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a") as stream:
        stream.write(text + "\n")
    monkeypatch.setattr(docs_check, "ROOT", repository)

    assert docs_check.main() == 1
    output = capsys.readouterr()
    assert output.out == ""
    assert output.err.startswith("Documentation command check failed:\n- ")
    assert output.err.count("\n") == 2  # the heading and one error
    assert error in output.err


def test_ignores_tests_and_generated_code(repository: Path) -> None:
    for name in (
        "backend/tests/test_example.py",
        "scripts/tests/test_example.py",
        "frontend/src/example.test.ts",
        "frontend/src/client/generated/api.ts",
    ):
        path = repository / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text('// docs/missing.md\nos.environ["MISSING"]; process.env.MISSING;\n')

    assert check_docs(repository).errors == []
