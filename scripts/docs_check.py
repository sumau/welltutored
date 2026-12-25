"""The Docs Check: every claim in the docs that a parser can check against the repository.

Run it from the root: `uv run python -m scripts.docs_check`. It uses only the standard
library. docs/code-checks.md lists what it checks.

Each rule is a pair of functions: `find_…` collects what a file names, with its line, and
`check_…` returns an error for each one that is wrong.
"""

import json
import os
import re
import sys
import unicodedata
from collections.abc import Collection, Iterable, Iterator
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath
from urllib.parse import unquote

ROOT = Path(__file__).parents[1]

IGNORED_FOLDERS = {".cache", ".git", ".local", ".venv", "dist", "node_modules"}


@dataclass(frozen=True)
class Reference:
    """Something a file names, such as a link or a command, and where it names it."""

    file: str
    line: int
    name: str

    @property
    def location(self) -> str:
        return f"{self.file}:{self.line}"


# ---- pnpm commands ----


@dataclass(frozen=True)
class Package:
    """A package.json: what `pnpm run` can call in it."""

    file: str
    name: str | None = None
    scripts: Collection[str] = ()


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


def pnpm_problem(command: str, packages: Iterable[Package]) -> str | None:
    """Why pnpm couldn't run this command's script, or None if it could."""
    words = re.findall(r"\"[^\"]*\"|'[^']*'|\S+", command)
    words = [re.sub(r"^['\"]|['\"]$", "", word) for word in words][1:]

    package_name = ""
    if words and words[0] == "--filter":
        package_name = "".join(words[1:2])
        words = words[2:]
    elif words and words[0].startswith("--filter="):
        package_name = words[0].removeprefix("--filter=")
        words = words[1:]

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

    if package_name:
        package = next((p for p in packages if p.name == package_name), None)
    else:
        package = next((p for p in packages if p.file == "package.json"), None)
    if not package:
        return (
            f'references package "{package_name or "the root package"}", '
            "but that package was not found."
        )
    if script not in package.scripts:
        return (
            f'references script "{script}" in "{package.name or package.file}", '
            "but that script was not found."
        )
    return None


def check_pnpm_commands(commands: Iterable[Reference], packages: Collection[Package]) -> list[str]:
    return [
        f'{command.location}: "{command.name}" {problem}'
        for command in commands
        if (problem := pnpm_problem(command.name, packages))
    ]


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


# ---- Links ----


def find_links(markdown: str, file: str) -> list[Reference]:
    """Every link to a file or a heading in the repository, not to another site."""
    return [
        Reference(file, number, link[1])
        for number, line in enumerate(markdown.split("\n"), start=1)
        for link in re.finditer(r"\[[^\]]+\]\(([^)\s]+)(?:\s+[\"'][^)]*)?\)", line)
        if not re.match(r"//|[a-z][a-z0-9+.-]*:", link[1], re.IGNORECASE)
    ]


def heading_anchors(markdown: str) -> list[str]:
    """The anchors GitHub gives a doc's headings.

    An anchor is the heading in lower case, with punctuation other than `-` and `_` dropped
    and each space made a `-`. A repeated heading gets `-1`, `-2` and so on. An explicit
    `<a id>` or `<a name>` counts too, and a heading in a fence is code.
    """
    anchors = []
    seen: dict[str, int] = {}
    for _, line in lines_outside_fences(markdown):
        anchors += re.findall(r"<a\s[^>]*\b(?:id|name)=[\"']([^\"']+)[\"']", line)
        heading = re.match(r" {0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$", line)
        if not heading:
            continue
        text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", heading[1])
        text = re.sub(r"<[^>]+>", "", text).lower()
        slug = "".join(
            character
            for character in text
            # The categories of letters, marks and numbers.
            if character in " _-" or unicodedata.category(character)[0] in "LMN"
        ).replace(" ", "-")
        repeats = seen.get(slug, 0)
        seen[slug] = repeats + 1
        anchors.append(f"{slug}-{repeats}" if repeats else slug)
    return anchors


def split_anchor(target: str) -> tuple[str, str]:
    path, *anchors = target.split("#")
    return path, anchors[0] if anchors else ""


def has_anchor(doc: Path, anchor: str) -> bool:
    return unquote(anchor) in heading_anchors(read(doc))


def check_links(links: Iterable[Reference], root: Path) -> list[str]:
    errors = []
    for link in links:
        path, anchor = split_anchor(link.name)
        path = path.split("?")[0]
        # A bare `#anchor` points into the doc it is in.
        target = os.path.normpath(root / link.file / ".." / path if path else root / link.file)
        shown = os.path.relpath(target, root)
        problem = None
        if shown == ".." or shown.startswith("../"):
            problem = "resolves outside the repository."
        elif not os.path.exists(target):
            problem = f'resolves to "{shown}", but that path was not found.'
        elif anchor and target.endswith(".md") and not has_anchor(Path(target), anchor):
            problem = f'points to "#{anchor}", but no heading in "{shown}" has that anchor.'
        if problem:
            errors.append(f'{link.location}: local link "{link.name}" {problem}')
    return errors


# ---- File names in inline code ----

# Names that look like files but that the repository never holds. Each is written in two
# parts, because this check also reads the doc names in Python files, this one included.
UNTRACKED_PATHS = {
    "GLOSSARY-MAP" + ".md",  # docs/agents/domain.md says there is none
}

# Top-level domains that are also the extension of some repository file
# (`Dockerfile.dev`), or plausibly will be.
TOP_LEVEL_DOMAINS = {"app", "com", "dev", "io", "net", "org", "uk"}


def extension_of(path: str) -> str:
    match = re.search(r"[^/]\.([a-z][a-z0-9]*)$", path, re.IGNORECASE)
    return match[1].lower() if match else ""


def is_hostname(name: str) -> bool:
    """`welltutored.fly.dev`, but not `Dockerfile.dev` or `vite.config.ts`."""
    return (
        re.fullmatch(r"[a-z0-9-]+(\.[a-z0-9-]+)+", name) is not None
        and extension_of(name) in TOP_LEVEL_DOMAINS
    )


def find_paths(markdown: str, file: str, extensions: Collection[str]) -> list[Reference]:
    """The files a doc names in inline code.

    A file is a name made of path characters, not starting with `/`, whose extension some
    file in the repository has. That leaves out URL routes (`/workspace`), identifiers
    (`zod/v4`, `clerkClient.users`), globs (`*.yml`) and hostnames. Fences are left out too:
    they hold commands and output.
    """
    return [
        Reference(file, number, name)
        for number, line in lines_outside_fences(markdown)
        for name in re.findall(r"`([^`]+)`", line)
        if re.fullmatch(r"[\w.@-][\w.@/-]*", name, re.ASCII)
        and not is_hostname(name)
        and extension_of(name) in extensions
    ]


def check_paths(
    paths: Iterable[Reference],
    repository_files: Collection[str],
    untracked: Collection[str] = UNTRACKED_PATHS,
) -> list[str]:
    """A name must be the end of some file's path, in whole segments. So the short
    `routes/workspace.py` counts, but `space.py` doesn't match it."""
    return [
        f'{path.location}: "{path.name}" names a file, but no file in the repository ends with '
        "that path. If it names a file a reader creates, add it to UNTRACKED_PATHS in "
        "scripts/docs_check.py."
        for path in paths
        if path.name not in untracked
        and not any(f"/{file}".endswith(f"/{path.name}") for file in repository_files)
    ]


# ---- Opening lines ----


def is_guide(file: str) -> bool:
    """A page someone reads to do a task. ADRs, docs/agents/ and the glossary follow
    templates of their own."""
    return file in {"README.md", "CONTRIBUTING.md"} or bool(re.fullmatch(r"docs/[^/]+\.md", file))


def check_opening(markdown: str, file: str) -> list[str]:
    """A guide opens with its title, then a line saying who it is for and when they need it.

    A parser can check only the shape: the line after the title has to be prose.
    """
    lines = [
        (number, line) for number, line in enumerate(markdown.split("\n"), start=1) if line.strip()
    ]
    title_line, title = lines[0] if lines else (1, "")
    if not title.startswith("# "):
        return [f'{file}:{title_line}: a guide starts with a "# " title.']

    # The reader doesn't see a comment, so the opening is the first line that isn't one.
    rest = [item for item in lines[1:] if not re.fullmatch(r"\s*<!--.*-->\s*", item[1])]
    number, opening = rest[0] if rest else (title_line, "")
    if opening and is_prose(opening):
        return []
    return [
        f"{file}:{number}: the title is followed by a line of prose saying who the guide is for "
        "and when they would need it."
    ]


def is_prose(line: str) -> bool:
    text = line.lstrip()
    return not (
        re.match(r" {4}|\t", line)  # indented code
        or re.match(r"#|[-*+] |[0-9]+[.)] |\||>|```|~~~|!\[", text)
        or re.fullmatch(r"([-*_])( *\1){2,} *", text)  # a rule
        # A line that is only a tag is a block, such as <details>. A tag that starts a
        # sentence, such as <abbr>, is prose.
        or re.fullmatch(r"<[^>]+>\s*", text)
    )


# ---- Environment variables ----


def find_environment_variables(source: str, file: str) -> list[Reference]:
    """The environment variables that a source file reads by name.

    In TypeScript and JavaScript that is a key of `process.env`: dotted, quoted or
    destructured. In Python it is a key of `os.environ`, or a field of the `Settings` class,
    which pydantic fills from the variable of the same name in upper case. A computed key
    names no variable, and an assignment isn't a read.
    """
    is_python = extension_of(file) == "py"
    names = python_variables(source) if is_python else javascript_variables(source)
    references = [Reference(file, line_number_at(source, index), name) for index, name in names]
    return sorted(references, key=lambda reference: reference.line)


def python_variables(source: str) -> Iterator[tuple[int, str]]:
    read_by_name = r"\bos\.environ(?:\.get\(|\[)\s*([\"'])(\w+)\1(?!\s*\]\s*=[^=])"
    for match in re.finditer(read_by_name, source):
        yield match.start(), match[2]
    class_body = r"^class Settings\(BaseSettings\):\n(?:(?: {4}.*)?\n)*"
    if settings := re.search(class_body, source, re.MULTILINE):
        for setting in re.finditer(r"^ {4}([a-z]\w*):", settings[0], re.MULTILINE):
            yield settings.start() + setting.start(), setting[1].upper()


def javascript_variables(source: str) -> Iterator[tuple[int, str]]:
    read_by_name = (
        r"process\.env(?:\.([A-Za-z_$][\w$]*)|\[\s*([\"'`])([^\"'`]+)\2\s*\])(?![\w$]|\s*=[^=])"
    )
    for match in re.finditer(read_by_name, source, re.ASCII):
        yield match.start(), match[1] or match[3]
    for match in re.finditer(r"\{([^{}]*)\}\s*=\s*process\.env\b", source):
        for item in match[1].split(","):
            name = re.split(r"\s*[:=]", item.strip(), maxsplit=1)[0]
            if re.fullmatch(r"[A-Za-z_$][\w$]*", name, re.ASCII):
                yield match.start(), name


def check_environment_variables(reads: Iterable[Reference], configuration: str) -> list[str]:
    """docs/configuration.md must name each variable in inline code: in its table, or in the
    paragraph that points to the doc covering a tool's variables."""
    named = set(re.findall(r"`([^`]+)`", configuration))
    return [
        f'{read.location}: the code reads "{read.name}", but docs/configuration.md does not '
        "name it. Add it to the table, or to the paragraph on variables only the tooling reads."
        for read in reads
        if read.name not in named
    ]


# ---- Docs named in comments ----


def has_hash_comments(file: str) -> bool:
    """Config and workflow files. Python is read whole instead, for its docstrings."""
    name = PurePosixPath(file).name
    return name.startswith("Dockerfile") or extension_of(name) in {"sh", "toml", "yaml", "yml"}


def hash_comments(source: str) -> Iterator[tuple[int, str]]:
    for number, line in enumerate(source.split("\n"), start=1):
        # At the start or after a space, so that a URL's fragment isn't a comment.
        if comment := re.search(r"(?:^|\s)#(.*)$", line):
            yield number, comment[1]


def slash_comments(source: str) -> Iterator[tuple[int, str]]:
    """The text of `//` and `/* */` comments, line by line."""
    in_block = False
    for number, rest in enumerate(source.split("\n"), start=1):
        text = ""
        while rest:
            if in_block:
                comment, end, rest = rest.partition("*/")
                text += f" {comment}"
                in_block = not end
                continue
            # At the start or after a space, so that `https://` isn't a comment.
            opening = re.search(r"(?:^|\s)/([/*])", rest)
            if not opening:
                break
            rest = rest[opening.end() :]
            if opening[1] == "/":
                text += f" {rest}"
                break
            in_block = True
        if text.strip():
            yield number, text


def find_comment_references(source: str, file: str) -> list[Reference]:
    """The docs that a comment points to: a path under docs/, or a name at the root, with or
    without an anchor. Nothing renders these, so a rename would leave them behind unseen."""
    lines: Iterable[tuple[int, str]]
    if extension_of(file) == "py":
        lines = enumerate(source.split("\n"), start=1)
    elif has_hash_comments(file):
        lines = hash_comments(source)
    else:
        lines = slash_comments(source)
    doc = r"(?<![\w./-])(?:docs/[\w./-]*?)?[\w-]+\.md(?:#[\w-]+)?(?![\w/-])"
    return [
        Reference(file, number, name)
        for number, text in lines
        for name in re.findall(doc, text, re.ASCII)
    ]


def check_comment_references(references: Iterable[Reference], root: Path) -> list[str]:
    errors = []
    for reference in references:
        path, anchor = split_anchor(reference.name)
        if not (root / path).exists():
            errors.append(
                f'{reference.location}: the comment names "{path}", but that file was not found.'
            )
        elif anchor and not has_anchor(root / path, anchor):
            errors.append(
                f'{reference.location}: the comment names "{reference.name}", '
                f'but no heading in "{path}" has that anchor.'
            )
    return errors


# ---- Reading the repository ----


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def line_number_at(text: str, index: int) -> int:
    return text.count("\n", 0, index) + 1


def lines_outside_fences(markdown: str) -> Iterator[tuple[int, str]]:
    in_fence = False
    for number, line in enumerate(markdown.split("\n"), start=1):
        if re.match(r"\s*(```|~~~)", line):
            in_fence = not in_fence
        elif not in_fence:
            yield number, line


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


def read_package(root: Path, file: str) -> Package:
    manifest = json.loads(read(root / file))
    scripts = manifest.get("scripts") or {}
    # pnpm treats a script with an empty command as missing.
    return Package(file, manifest.get("name"), [name for name in scripts if scripts[name]])


@dataclass
class Result:
    """What the check read, so that finding nothing shows, and what is wrong with it."""

    pnpm_commands: list[Reference] = field(default_factory=list)
    python_modules: list[Reference] = field(default_factory=list)
    links: list[Reference] = field(default_factory=list)
    paths: list[Reference] = field(default_factory=list)
    environment_variables: list[Reference] = field(default_factory=list)
    comment_references: list[Reference] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


def check_docs(root: Path) -> Result:
    files = files_in(root)
    extensions = {extension_of(file) for file in files} - {""}
    packages = [
        read_package(root, file)
        for file in files
        if re.fullmatch(r"((backend|frontend|scripts)/(.+/)?)?package\.json", file)
    ]
    found = Result()
    workflow_commands = []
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
        workflow_commands += find_workflow_commands(workflow, file)
        found.python_modules += find_python_modules(workflow, file)

    for file in files:
        if is_source(file) or has_hash_comments(file):
            source = read(root / file)
            found.comment_references += find_comment_references(source, file)
            if is_source(file):
                found.environment_variables += find_environment_variables(source, file)

    configuration = root / "docs/configuration.md"
    found.errors = [
        *check_pnpm_commands(found.pnpm_commands, packages),
        *check_links(found.links, root),
        *check_paths(found.paths, files),
        *check_pnpm_commands(workflow_commands, packages),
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
