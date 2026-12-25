from pathlib import Path

from scripts.docs_check.check_links import (
    check_comment_references,
    check_links,
    check_paths,
    find_comment_references,
    find_links,
    find_paths,
    heading_anchors,
)
from scripts.docs_check.utils import Reference
from scripts.tests.docs_check.references import found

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
        "reader creates, add it to UNTRACKED_PATHS in scripts/docs_check/check_links.py."
    )

    assert check_paths(paths, files, untracked={".env.local"}) == [
        f'docs/architecture.md:3: "routes/missing.ts" {advice}'
    ]
    assert check_paths(paths[3:4], ["backend/src/routes/my-workspace.ts"]) == [
        f'docs/architecture.md:4: "workspace.ts" {advice}'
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
