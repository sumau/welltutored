import pytest

from scripts.docs_check.check_opening_lines import check_opening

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
