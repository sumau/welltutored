"""Does each guide open by saying who it is for?"""

import re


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
