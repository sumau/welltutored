from pathlib import Path

import pytest

from scripts.docs_check.__main__ import check_docs
from scripts.docs_check.check_commands import (
    check_pnpm_commands,
    check_python_modules,
    find_pnpm_commands,
    find_python_modules,
    find_workflow_commands,
)
from scripts.docs_check.utils import Reference
from scripts.tests.docs_check.references import found

# ---- pnpm commands ----


def test_finds_pnpm_commands_in_inline_code_and_fences() -> None:
    markdown = """\
- `docker compose exec web pnpm run dev` — start the frontend

```sh
SMOKE_BASE_URL=https://example.test pnpm smoke:public-site
```

The phrase pnpm workspaces is not a command.
"""

    commands = find_pnpm_commands(markdown, "docs/example.md")

    assert commands == [
        Reference("docs/example.md", 1, "pnpm run dev"),
        Reference("docs/example.md", 4, "pnpm smoke:public-site"),
    ]


def test_accepts_a_script_with_and_without_run() -> None:
    commands = [
        Reference("README.md", 1, "pnpm run build"),
        Reference("README.md", 2, "pnpm test"),
    ]

    assert check_pnpm_commands(commands, {"build", "test"}) == []


def test_reports_a_missing_script() -> None:
    commands = [
        Reference("docs/example.md", 4, "pnpm missing"),
        Reference("docs/example.md", 8, "pnpm run missing"),
    ]

    assert check_pnpm_commands(commands, {"build"}) == [
        'docs/example.md:4: "pnpm missing" references script "missing", '
        "but that script was not found in frontend/package.json.",
        'docs/example.md:8: "pnpm run missing" references script "missing", '
        "but that script was not found in frontend/package.json.",
    ]


def test_every_script_is_missing_without_a_package_file(repository: Path) -> None:
    (repository / "frontend/package.json").unlink()
    (repository / "docs/pipeline.md").write_text("# Pipeline\n\nRun `pnpm run build`.\n")

    assert check_docs(repository).errors == [
        'docs/pipeline.md:3: "pnpm run build" references script "build", '
        "but that script was not found in frontend/package.json."
    ]


@pytest.mark.parametrize("scripts", ['{"build": ""}', "{}", "null"])
def test_a_script_without_a_command_is_missing(repository: Path, scripts: str) -> None:
    (repository / "frontend/package.json").write_text(f'{{"scripts": {scripts}}}')
    (repository / "docs/pipeline.md").write_text("# Pipeline\n\nRun `pnpm run build`.\n")

    assert check_docs(repository).errors == [
        'docs/pipeline.md:3: "pnpm run build" references script "build", '
        "but that script was not found in frontend/package.json."
    ]


@pytest.mark.parametrize(
    ("command", "problem"),
    [
        ("pnpm", "has no script name."),
        ("pnpm run", "has no script name after run."),
        # There is one package, so nothing needs one of these.
        ("pnpm -r run build", 'has unsupported pnpm option "-r".'),
        ("pnpm --filter example run build", 'has unsupported pnpm option "--filter".'),
    ],
)
def test_reports_a_command_it_cannot_resolve(command: str, problem: str) -> None:
    errors = check_pnpm_commands([Reference("README.md", 1, command)], {"build"})

    assert errors == [f'README.md:1: "{command}" {problem}']


WORKFLOW = """\
jobs:
  verify:
    steps:
      - uses: actions/checkout@v4
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      - name: Verify
        run: pnpm run verify && pnpm docs:check
      - name: Smoke
        run: |
          echo checking
          pnpm run smoke:public-site
      - name: Deploy
        run: flyctl deploy --remote-only
"""


def test_finds_the_scripts_that_inline_and_block_run_steps_call() -> None:
    commands = find_workflow_commands(WORKFLOW, ".github/workflows/ci.yml")

    # `pnpm install` names no script, and neither does a step without pnpm.
    assert commands == [
        Reference(".github/workflows/ci.yml", 8, "pnpm run verify"),
        Reference(".github/workflows/ci.yml", 8, "pnpm docs:check"),
        Reference(".github/workflows/ci.yml", 12, "pnpm run smoke:public-site"),
    ]


def test_reports_a_missing_script_in_a_workflow() -> None:
    workflow = """\
jobs:
  deploy:
    steps:
      - name: Public Site Smoke
        run: pnpm run missing
"""

    commands = find_workflow_commands(workflow, ".github/workflows/ci.yml")

    assert check_pnpm_commands(commands, {"build"}) == [
        '.github/workflows/ci.yml:5: "pnpm run missing" references script "missing", '
        "but that script was not found in frontend/package.json."
    ]


# ---- Python commands ----


def test_finds_the_modules_that_docs_run() -> None:
    markdown = """\
Run `uv run python -m scripts.docs_check`, or `python3 -m scripts.seed`. Then `uv run python
-m scripts.wrapped` and `python -m http.server`, but not `python -m scripts.…`.

```sh
SMOKE_BASE_URL=https://example.test uv run python -m scripts.smoke.hostnames
```
"""

    assert found(find_python_modules(markdown, "docs/example.md")) == [
        (1, "scripts.docs_check"),
        (1, "scripts.seed"),
        (2, "scripts.wrapped"),
        (5, "scripts.smoke.hostnames"),
    ]


def test_finds_the_modules_that_a_workflow_runs() -> None:
    workflow = """\
steps:
  - run: uv run python -m scripts.docs_check
  - run: |
      uv run alembic upgrade head
      uv run python -m scripts.seed && uv run --only-group smoke python -m scripts.smoke.hostnames
  - run: >
      uv run python -m
      scripts.folded
"""

    assert found(find_python_modules(workflow, ".github/workflows/ci.yml")) == [
        (2, "scripts.docs_check"),
        (5, "scripts.seed"),
        (5, "scripts.smoke.hostnames"),
        (7, "scripts.folded"),
    ]


@pytest.mark.parametrize(
    "command",
    [
        'python -m "scripts.gone"',
        "python -m 'scripts.gone'",
        "**python -m scripts.gone.**",
        "python -m scripts.gone, then `scripts.smoke.*`",
    ],
)
def test_finds_a_module_in_quotes_or_before_punctuation(command: str) -> None:
    assert found(find_python_modules(command, "docs/example.md")) == [(1, "scripts.gone")]


@pytest.mark.parametrize(
    "name",
    [
        "scripts.<name>",
        "scripts.smoke.<name>",
        "scripts.smoke.*",
        "scripts.smoke.…",
        "scripts.smoke.{hostnames,public_site}",
        "scripts.smoke.${{ matrix.smoke }}",
    ],
)
def test_ignores_a_placeholder_for_a_module(name: str) -> None:
    assert find_python_modules(f"`python -m {name}`", "docs/example.md") == []


def test_accepts_a_module_in_the_root_scripts_or_the_backends(repository: Path) -> None:
    modules = [
        Reference("README.md", 1, "scripts.docs_check"),
        Reference("README.md", 2, "scripts.smoke.hostnames"),
        Reference("README.md", 3, "scripts.report"),
        Reference("README.md", 4, "scripts.seed"),
    ]

    assert check_python_modules(modules, repository) == []


@pytest.mark.parametrize(
    "module",
    [
        "scripts.missing",
        "scripts.hostnames",  # it is in scripts/smoke/
        "scripts.smoke",  # a folder with nothing to run
        "scripts.docs-check",
        "scripts.docs_check.py",
    ],
)
def test_reports_a_module_that_does_not_exist(repository: Path, module: str) -> None:
    errors = check_python_modules([Reference("docs/example.md", 3, module)], repository)

    assert errors == [
        f'docs/example.md:3: "python -m {module}" references module "{module}", '
        "but that module was not found in scripts/ or backend/scripts/."
    ]
