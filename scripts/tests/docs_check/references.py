"""A short way for the Docs Check's tests to compare what a rule found."""

from scripts.docs_check.utils import Reference


def found(references: list[Reference]) -> list[tuple[int, str]]:
    return [(reference.line, reference.name) for reference in references]
