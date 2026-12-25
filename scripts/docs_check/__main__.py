"""The Docs Check: every claim in the docs that a parser can check against the repository.

Run it from the root: `uv run python -m scripts.docs_check`. It uses only the standard
library. docs/code-checks.md lists what it checks.

Each `check_….py` file holds the rules on one subject. Most rules are a pair of functions:
`find_…` collects what a file names, with its line, and `check_…` returns an error for each
one that is wrong.
"""

import os
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

from scripts.docs_check.check_commands import (
    check_pnpm_commands,
    check_python_modules,
    find_pnpm_commands,
    find_python_modules,
    find_workflow_commands,
    read_scripts,
)
from scripts.docs_check.check_environment_variables import (
    check_environment_variables,
    find_environment_variables,
)
from scripts.docs_check.check_links import (
    check_comment_references,
    check_links,
    check_paths,
    find_comment_references,
    find_links,
    find_paths,
    has_hash_comments,
)
from scripts.docs_check.check_opening_lines import check_opening, is_guide
from scripts.docs_check.utils import ROOT, Reference, extension_of, read

IGNORED_FOLDERS = {".cache", ".git", ".local", ".venv", "dist", "node_modules"}


def files_in(root: Path) -> list[str]:
    """Every file in the repository, by its path from the root.

    It walks the folders rather than asking git, so a local file that git ignores, such as
    `.env`, counts here. CI, on a clean checkout, is the stricter run.
    """
    files = []
    for folder, subfolders, names in os.walk(root):
        subfolders[:] = [name for name in subfolders if name not in IGNORED_FOLDERS]
        files += [
            (Path(folder) / name).relative_to(root).as_posix()
            for name in names
            if not (Path(folder) / name).is_symlink()
        ]
    return sorted(files)


def is_doc(file: str) -> bool:
    return file in {"README.md", "CONTRIBUTING.md", "GLOSSARY.md"} or (
        file.startswith("docs/") and file.endswith(".md")
    )


def is_source(file: str) -> bool:
    """Not generated code, and not tests: a test sets variables to exercise the code, and its
    examples aren't references."""
    return (
        extension_of(file) in {"cjs", "cts", "js", "jsx", "mjs", "mts", "py", "ts", "tsx"}
        and "generated" not in file.split("/")
        and not file.startswith(("backend/tests/", "scripts/tests/"))
        and not re.search(r"\.test\.[^/]+$", file)
    )


def is_workflow(file: str) -> bool:
    return re.fullmatch(r"\.github/workflows/[^/]+\.ya?ml", file) is not None


@dataclass
class Result:
    """What the check read, so that finding nothing shows, and what is wrong with it."""

    pnpm_commands: list[Reference] = field(default_factory=list)
    workflow_commands: list[Reference] = field(default_factory=list)
    python_modules: list[Reference] = field(default_factory=list)
    links: list[Reference] = field(default_factory=list)
    paths: list[Reference] = field(default_factory=list)
    environment_variables: list[Reference] = field(default_factory=list)
    comment_references: list[Reference] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


def check_docs(root: Path) -> Result:
    files = files_in(root)
    extensions = {extension_of(file) for file in files} - {""}
    scripts = read_scripts(root)
    found = Result()
    opening_errors = []

    for file in filter(is_doc, files):
        markdown = read(root / file)
        found.pnpm_commands += find_pnpm_commands(markdown, file)
        found.python_modules += find_python_modules(markdown, file)
        found.links += find_links(markdown, file)
        found.paths += find_paths(markdown, file, extensions)
        if is_guide(file):
            opening_errors += check_opening(markdown, file)

    # A wrong name in the deploy workflow would otherwise fail only once the site has shipped.
    for file in filter(is_workflow, files):
        workflow = read(root / file)
        found.workflow_commands += find_workflow_commands(workflow, file)
        found.python_modules += find_python_modules(workflow, file)

    for file in files:
        if is_source(file) or has_hash_comments(file):
            source = read(root / file)
            found.comment_references += find_comment_references(source, file)
            if is_source(file):
                found.environment_variables += find_environment_variables(source, file)

    configuration = root / "docs/configuration.md"
    found.errors = [
        *check_pnpm_commands(found.pnpm_commands, scripts),
        *check_links(found.links, root),
        *check_paths(found.paths, files),
        *check_pnpm_commands(found.workflow_commands, scripts),
        *check_python_modules(found.python_modules, root),
        *opening_errors,
        *check_environment_variables(
            found.environment_variables, read(configuration) if configuration.exists() else ""
        ),
        *check_comment_references(found.comment_references, root),
    ]
    return found


def main() -> int:
    result = check_docs(ROOT)
    if result.errors:
        print("Documentation command check failed:", file=sys.stderr)
        for error in result.errors:
            print(f"- {error}", file=sys.stderr)
        return 1
    print(
        f"Documentation check passed ({len(result.pnpm_commands)} commands, "
        f"{len(result.python_modules)} Python commands, "
        f"{len(result.links)} local links, {len(result.paths)} file paths, "
        f"{len(result.environment_variables)} environment variable reads and "
        f"{len(result.comment_references)} doc references in comments checked)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
