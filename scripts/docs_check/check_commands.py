"""Do the pnpm and Python commands in the docs and the workflows exist?"""

import json
import re
from collections.abc import Collection, Iterable, Iterator
from pathlib import Path

from scripts.docs_check.utils import Reference, line_number_at, read

# ---- pnpm commands ----


# The repository's only package.json: what `pnpm run` can call is in it.
PACKAGE_FILE = "frontend/package.json"

# pnpm's own subcommands, which name no script. The docs write `pnpm run <script>`, but a
# workflow also has to install. Only the ones a workflow plausibly runs are listed.
PNPM_SUBCOMMANDS = {
    "add",
    "audit",
    "config",
    "dlx",
    "exec",
    "fetch",
    "install",
    "link",
    "prune",
    "rebuild",
    "remove",
    "store",
    "update",
    "why",
}


def find_pnpm_commands(markdown: str, file: str) -> list[Reference]:
    """The `pnpm` command on each line, if it is in inline code or a fence."""
    commands = []
    in_fence = False
    for number, line in enumerate(markdown.split("\n"), start=1):
        if line.lstrip().startswith("```"):
            in_fence = not in_fence
            continue
        before, pnpm, after = line.partition("pnpm")
        if not pnpm or not (in_fence or "`" in before):
            continue
        command = re.split(r"`| —| #", pnpm + after, maxsplit=1)[0].strip()
        command = re.sub(r"[.,;:]$", "", command)
        if command.startswith("pnpm "):
            commands.append(Reference(file, number, command))
    return commands


def run_steps(workflow: str) -> Iterator[tuple[int, str]]:
    """Each line of shell in a workflow's `run:` steps, with its line number.

    A scan, not a YAML parse, because `run:` is the only key that holds shell. A block
    (`run: |`) goes on until the indentation drops back to the key's own.
    """
    block_indent: int | None = None
    for number, line in enumerate(workflow.split("\n"), start=1):
        if not line.strip():
            continue
        if block_indent is not None:
            if len(line) - len(line.lstrip()) > block_indent:
                yield number, line.strip()
                continue
            block_indent = None
        if step := re.match(r"(\s*)-?\s*run:\s*(.*)$", line):
            value = step[2].strip()
            if value in {"|", ">", "|-", ">-"}:
                block_indent = len(step[1])
            else:
                yield number, re.sub(r"^['\"]|['\"]$", "", value)


def find_workflow_commands(workflow: str, file: str) -> list[Reference]:
    """Every `pnpm` command in the `run:` steps, except pnpm's own subcommands."""
    commands = []
    for number, shell in run_steps(workflow):
        for part in re.split(r"&&|\|\||;|\|", shell):
            _, pnpm, after = part.partition("pnpm")
            command = (pnpm + after).strip()
            if command and not PNPM_SUBCOMMANDS.intersection(command.split()[1:2]):
                commands.append(Reference(file, number, command))
    return commands


def pnpm_problem(command: str, scripts: Collection[str]) -> str | None:
    """Why pnpm couldn't run this command's script, or None if it could."""
    words = re.findall(r"\"[^\"]*\"|'[^']*'|\S+", command)
    words = [re.sub(r"^['\"]|['\"]$", "", word) for word in words][1:]

    match words:
        case [] | ["", *_]:
            return "has no script name."
        case ["run"] | ["run", "", *_]:
            return "has no script name after run."
        case ["run", script, *_]:
            pass
        case [option, *_] if option.startswith("-"):
            return f'has unsupported pnpm option "{option}".'
        case [script, *_]:
            pass

    if script not in scripts:
        return f'references script "{script}", but that script was not found in {PACKAGE_FILE}.'
    return None


def check_pnpm_commands(commands: Iterable[Reference], scripts: Collection[str]) -> list[str]:
    return [
        f'{command.location}: "{command.name}" {problem}'
        for command in commands
        if (problem := pnpm_problem(command.name, scripts))
    ]


def read_scripts(root: Path) -> list[str]:
    """What `pnpm run` can call. Without the file that is nothing, so every command fails."""
    if not (root / PACKAGE_FILE).exists():
        return []
    scripts = json.loads(read(root / PACKAGE_FILE)).get("scripts") or {}
    # pnpm treats a script with an empty command as missing.
    return [name for name in scripts if scripts[name]]


# ---- Python commands ----


def find_python_modules(text: str, file: str) -> list[Reference]:
    """Every module that a doc or a workflow runs with `python -m scripts.…`.

    It searches the whole text, because a command can wrap onto the next line, and matches
    from the `-m`, so any options and any way of naming Python count. A name that goes on
    to a placeholder, such as `scripts.smoke.<name>` or `scripts.smoke.*`, names no module.
    """
    placeholder = r"\.(?:<\w|\*(?!\*)|[{$…])"
    command = rf"(?<![\w-])-m[\s\\]+[\"']?(scripts\.[\w.-]*\w)(?![\w.-]*{placeholder})"
    return [
        Reference(file, line_number_at(text, match.start()), match[1])
        for match in re.finditer(command, text)
    ]


def check_python_modules(modules: Iterable[Reference], root: Path) -> list[str]:
    """The root's commands run from the root and the backend's from backend/, so either
    folder may hold the module. A folder can be run only if it has a `__main__.py`."""

    def exists(module: str) -> bool:
        path = module.replace(".", "/")
        return any(
            (root / folder / file).is_file()
            for folder in ("", "backend")
            for file in (f"{path}.py", f"{path}/__main__.py")
        )

    return [
        f'{module.location}: "python -m {module.name}" references module "{module.name}", '
        "but that module was not found in scripts/ or backend/scripts/."
        for module in modules
        if not exists(module.name)
    ]
