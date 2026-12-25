from pathlib import Path

import pytest

from scripts import docs_check
from scripts.docs_check import (
    ROOT,
    Reference,
    check_comment_references,
    check_docs,
    check_environment_variables,
    check_links,
    check_opening,
    check_paths,
    check_pnpm_commands,
    check_python_modules,
    find_comment_references,
    find_environment_variables,
    find_links,
    find_paths,
    find_pnpm_commands,
    find_python_modules,
    find_workflow_commands,
    heading_anchors,
)


def found(references: list[Reference]) -> list[tuple[int, str]]:
    return [(reference.line, reference.name) for reference in references]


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
        "scripts/smoke/domain.py": "",
        "scripts/report/__main__.py": "",
        "backend/scripts/seed.py": "",
    }
    for name, text in files.items():
        path = tmp_path / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
    return tmp_path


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
SMOKE_BASE_URL=https://example.test uv run python -m scripts.smoke.domain
```
"""

    assert found(find_python_modules(markdown, "docs/example.md")) == [
        (1, "scripts.docs_check"),
        (1, "scripts.seed"),
        (2, "scripts.wrapped"),
        (5, "scripts.smoke.domain"),
    ]


def test_finds_the_modules_that_a_workflow_runs() -> None:
    workflow = """\
steps:
  - run: uv run python -m scripts.docs_check
  - run: |
      uv run alembic upgrade head
      uv run python -m scripts.seed && uv run --only-group smoke python -m scripts.smoke.domain
  - run: >
      uv run python -m
      scripts.folded
"""

    assert found(find_python_modules(workflow, ".github/workflows/ci.yml")) == [
        (2, "scripts.docs_check"),
        (5, "scripts.seed"),
        (5, "scripts.smoke.domain"),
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
        "scripts.smoke.{domain,public_site}",
        "scripts.smoke.${{ matrix.smoke }}",
    ],
)
def test_ignores_a_placeholder_for_a_module(name: str) -> None:
    assert find_python_modules(f"`python -m {name}`", "docs/example.md") == []


def test_accepts_a_module_in_the_root_scripts_or_the_backends(repository: Path) -> None:
    modules = [
        Reference("README.md", 1, "scripts.docs_check"),
        Reference("README.md", 2, "scripts.smoke.domain"),
        Reference("README.md", 3, "scripts.report"),
        Reference("README.md", 4, "scripts.seed"),
    ]

    assert check_python_modules(modules, repository) == []


@pytest.mark.parametrize(
    "module",
    [
        "scripts.missing",
        "scripts.domain",  # it is in scripts/smoke/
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


# ---- Links ----


def test_finds_local_links_and_anchors_but_not_other_sites() -> None:
    markdown = """\
[code checks](code-checks.md)
[specific section](code-checks.md#api-server)
[outside](../CONTRIBUTING.md)
[anchor only](#overview)
[website](https://example.test/docs)
[protocol-relative](//example.test/docs)
"""

    assert find_links(markdown, "docs/pipeline.md") == [
        Reference("docs/pipeline.md", 1, "code-checks.md"),
        Reference("docs/pipeline.md", 2, "code-checks.md#api-server"),
        Reference("docs/pipeline.md", 3, "../CONTRIBUTING.md"),
        Reference("docs/pipeline.md", 4, "#overview"),
    ]


def test_reports_a_link_to_nothing_or_outside_the_repository(repository: Path) -> None:
    links = [
        Reference("docs/pipeline.md", 10, "first-deploy.md"),
        Reference("docs/pipeline.md", 11, "missing.md#section"),
        Reference("docs/pipeline.md", 12, "../../outside.md"),
    ]

    assert check_links(links, repository) == [
        'docs/pipeline.md:11: local link "missing.md#section" resolves to "docs/missing.md", '
        "but that path was not found.",
        'docs/pipeline.md:12: local link "../../outside.md" resolves outside the repository.',
    ]


def test_gives_headings_the_anchors_github_does() -> None:
    markdown = """\
# Smoke checks
## Fly.io
## `TRUSTED_ORIGINS`
## Rehearsing a push on a Neon branch
### Step 1: [the owner](owner.md) & co.
## Fly.io
```md
## Not a heading
```
<a id="custom-anchor"></a>
## Closed heading ##
## Café £5
"""

    assert heading_anchors(markdown) == [
        "smoke-checks",
        "flyio",
        "trusted_origins",
        "rehearsing-a-push-on-a-neon-branch",
        "step-1-the-owner--co",
        "flyio-1",
        "custom-anchor",
        "closed-heading",
        "café-5",
    ]


def test_reports_a_link_whose_anchor_matches_no_heading(repository: Path) -> None:
    links = [
        Reference("docs/pipeline.md", 1, "first-deploy.md#promote-the-first-owner"),
        Reference("docs/pipeline.md", 2, "first-deploy.md#no-such-heading"),
        Reference("docs/pipeline.md", 3, "#no-such-heading"),
        Reference("docs/pipeline.md", 4, "missing.md#section"),
        Reference("docs/pipeline.md", 5, "#overview"),
    ]

    # A missing file is reported once, for the file.
    assert check_links(links, repository) == [
        'docs/pipeline.md:2: local link "first-deploy.md#no-such-heading" points to '
        '"#no-such-heading", but no heading in "docs/first-deploy.md" has that anchor.',
        'docs/pipeline.md:3: local link "#no-such-heading" points to "#no-such-heading", '
        'but no heading in "docs/pipeline.md" has that anchor.',
        'docs/pipeline.md:4: local link "missing.md#section" resolves to "docs/missing.md", '
        "but that path was not found.",
    ]


# ---- File names in inline code ----


def test_finds_file_names_but_not_routes_identifiers_hostnames_or_fences() -> None:
    markdown = """\
The router is `routes/workspace.ts`, served at `/workspace`.
Import from `zod/v4`; the host is `welltutored.co.uk`; see `*.yml`.
```sh
cat `missing.ts`
```
Build with `docker/Dockerfile.dev`.
Deploy to `welltutored.fly.dev`, configured in `vite.config.ts`.
"""

    paths = find_paths(markdown, "docs/architecture.md", {"ts", "dev", "yml"})

    assert found(paths) == [
        (1, "routes/workspace.ts"),
        (6, "docker/Dockerfile.dev"),
        (7, "vite.config.ts"),
    ]


def test_matches_a_file_name_by_the_end_of_a_path_in_whole_segments() -> None:
    paths = [
        Reference("docs/architecture.md", 1, "routes/workspace.ts"),
        Reference("docs/architecture.md", 2, "README.md"),
        Reference("docs/architecture.md", 3, "routes/missing.ts"),
        Reference("docs/architecture.md", 4, "workspace.ts"),
        Reference("docs/local-docker.md", 5, ".env.local"),
    ]
    files = ["README.md", "backend/src/routes/my-workspace.ts", "backend/src/routes/workspace.ts"]
    advice = (
        "names a file, but no file in the repository ends with that path. If it names a file a "
        "reader creates, add it to UNTRACKED_PATHS in scripts/docs_check.py."
    )

    assert check_paths(paths, files, untracked={".env.local"}) == [
        f'docs/architecture.md:3: "routes/missing.ts" {advice}'
    ]
    assert check_paths(paths[3:4], ["backend/src/routes/my-workspace.ts"]) == [
        f'docs/architecture.md:4: "workspace.ts" {advice}'
    ]


# ---- Opening lines ----

NO_OPENING = (
    "the title is followed by a line of prose saying who the guide is for and when they "
    "would need it."
)


@pytest.mark.parametrize(
    "markdown",
    [
        "# Smoke checks\n\nFor whoever runs a smoke check.\n\n## The Public Site Smoke",
        "# Guide\n\n<abbr>CI</abbr> runs for whoever opens a pull request.",
        "# Guide\n<!-- generated -->\n\nFor whoever runs a smoke check.",
    ],
    ids=["prose", "inline HTML", "after a comment"],
)
def test_accepts_a_guide_that_opens_with_prose(markdown: str) -> None:
    assert check_opening(markdown, "docs/guide.md") == []


@pytest.mark.parametrize("markdown", ["Some prose.\n", " \n", ""])
def test_reports_a_guide_without_a_title(markdown: str) -> None:
    assert check_opening(markdown, "docs/untitled.md") == [
        'docs/untitled.md:1: a guide starts with a "# " title.'
    ]


@pytest.mark.parametrize(
    "opening",
    [
        "## Usage",
        "- a list",
        "1. a step",
        "1) a step",
        "| a | table |",
        "> a quote",
        "```sh",
        "~~~sh",
        "    pnpm run build",
        "---",
        "![a diagram](diagram.svg)",
        "<details>",
    ],
)
def test_reports_a_guide_that_opens_with_something_else(opening: str) -> None:
    assert check_opening(f"# Guide\n\n{opening}", "docs/guide.md") == [
        f"docs/guide.md:3: {NO_OPENING}"
    ]


def test_reports_a_guide_with_nothing_after_its_title() -> None:
    assert check_opening("# Guide\n", "docs/guide.md") == [f"docs/guide.md:1: {NO_OPENING}"]


# ---- Environment variables ----


def test_finds_the_variables_typescript_reads_by_name() -> None:
    source = """\
const port = process.env.PORT ?? '8080';
const level = process.env["LOG_LEVEL"];
const {
  DATABASE_URL,
  NODE_ENV: mode = 'development',
  ...rest
} = process.env;
const value = process.env[key];
process.env.TRUSTED_ORIGINS = 'https://example.test';
if (process.env.CI === 'true') {}
const options = { ...process.env };
"""

    assert found(find_environment_variables(source, "lib/example.ts")) == [
        (1, "PORT"),
        (2, "LOG_LEVEL"),
        (3, "DATABASE_URL"),
        (3, "NODE_ENV"),
        (10, "CI"),
    ]


def test_finds_the_variables_python_reads_settings_included() -> None:
    source = """\
class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra='ignore')

    database_url: str = Field(
        default="postgres://localhost", min_length=1
    )
    log_level: str = "info"


class Other(BaseModel):
    not_a_setting: str

origin = os.environ.get("PUBLIC_ORIGIN", "")
root = os.environ["WEB_CLIENT_ROOT"]
os.environ["PORT"] = "8080"
"""

    assert found(find_environment_variables(source, "app/example.py")) == [
        (4, "DATABASE_URL"),
        (7, "LOG_LEVEL"),
        (13, "PUBLIC_ORIGIN"),
        (14, "WEB_CLIENT_ROOT"),
    ]


def test_reports_a_variable_the_configuration_page_does_not_name() -> None:
    reads = [
        Reference("lib/example.ts", 1, "PORT"),
        Reference("lib/example.ts", 2, "BASE_PATH"),
        Reference("lib/example.ts", 3, "LOG_LEVEL"),
    ]
    configuration = "| `PORT` | runtime |\n\nLOG_LEVEL is mentioned, but not as code."
    advice = (
        "but docs/configuration.md does not name it. Add it to the table, or to the paragraph on "
        "variables only the tooling reads."
    )

    assert check_environment_variables(reads, configuration) == [
        f'lib/example.ts:2: the code reads "BASE_PATH", {advice}',
        f'lib/example.ts:3: the code reads "LOG_LEVEL", {advice}',
    ]


# ---- Docs named in comments ----


def test_finds_the_docs_that_typescript_comments_name() -> None:
    source = """\
// The guarded update from docs/first-deploy.md#owner, then a link.
const path = "docs/strings-are-not-comments.md";
fetch("https://example.test/README.md"); // see GLOSSARY.md.
/* A block comment naming
 * docs/pipeline.md across lines. */
const glob = `*.md`;
"""

    assert found(find_comment_references(source, "lib/example.ts")) == [
        (1, "docs/first-deploy.md#owner"),
        (3, "GLOSSARY.md"),
        (5, "docs/pipeline.md"),
    ]


def test_finds_the_docs_that_config_comments_name() -> None:
    source = """\
# See docs/first-deploy.md for the secrets.
url = "https://example.test/#docs/fragment.md"
  strategy = "bluegreen" # docs/pipeline.md
"""

    assert found(find_comment_references(source, "fly.toml")) == [
        (1, "docs/first-deploy.md"),
        (3, "docs/pipeline.md"),
    ]


def test_finds_the_docs_that_python_docstrings_name() -> None:
    source = '"""Shares one address\n(docs/architecture.md)."""\n'

    assert found(find_comment_references(source, "app/example.py")) == [(2, "docs/architecture.md")]


def test_reports_a_comment_that_names_a_missing_doc_or_heading(repository: Path) -> None:
    references = [
        Reference("fly.toml", 1, "docs/pipeline.md"),
        Reference("fly.toml", 2, "docs/first-deploy.md#promote-the-first-owner"),
        Reference("fly.toml", 3, "docs/deploying.md"),
        Reference("fly.toml", 4, "docs/first-deploy.md#the-owner"),
    ]

    assert check_comment_references(references, repository) == [
        'fly.toml:3: the comment names "docs/deploying.md", but that file was not found.',
        'fly.toml:4: the comment names "docs/first-deploy.md#the-owner", but no heading in '
        '"docs/first-deploy.md" has that anchor.',
    ]


# ---- The whole check ----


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
