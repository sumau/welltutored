"""Do the links, the file names in inline code and the docs named in comments exist?"""

import os
import re
import unicodedata
from collections.abc import Collection, Iterable, Iterator
from pathlib import Path, PurePosixPath
from urllib.parse import unquote

from scripts.docs_check.utils import Reference, extension_of, read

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


def lines_outside_fences(markdown: str) -> Iterator[tuple[int, str]]:
    in_fence = False
    for number, line in enumerate(markdown.split("\n"), start=1):
        if re.match(r"\s*(```|~~~)", line):
            in_fence = not in_fence
        elif not in_fence:
            yield number, line


# ---- File names in inline code ----


# Names that look like files but that the repository never holds. Each is written in two
# parts, because this check also reads the doc names in Python files, this one included.
UNTRACKED_PATHS = {
    "GLOSSARY-MAP" + ".md",  # docs/agents/domain.md says there is none
}

# Endings that mark a name as a website, not a file. A file can have one too: a
# `Dockerfile.dev`, say, if the repository had one. Its capital letter is what tells
# `is_hostname` that it isn't a website.
TOP_LEVEL_DOMAINS = {"app", "com", "dev", "io", "net", "org", "uk"}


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
        "scripts/docs_check/check_links.py."
        for path in paths
        if path.name not in untracked
        and not any(f"/{file}".endswith(f"/{path.name}") for file in repository_files)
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
