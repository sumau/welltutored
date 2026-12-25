"""Is each environment variable the code reads in docs/configuration.md?"""

import re
from collections.abc import Iterable, Iterator

from scripts.docs_check.utils import Reference, extension_of, line_number_at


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
