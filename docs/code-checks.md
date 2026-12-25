# Code checks

For whoever writes a test or reads a red `verify`: the checks that run against
the repository before a merge, and how to write a test. Checks against a running
site are in [smoke-checks.md](smoke-checks.md).

CI's `verify` job runs four sets. To run everything it does, run all four:

- `uv run python -m scripts.docs_check`, [the Docs Check](#the-docs-check).
- `docker compose run --rm verify-frontend`, which runs `pnpm run verify`: the
  [frontend's](#web-application) format check, lint, tests, typecheck, build, API
  codegen check and CSS size budget.
- The [Python scripts' checks](#repository-scripts), from the root.
- The [API's checks](#api-server), from `backend/`.

The `pnpm` commands on this page run inside the containers: prefix them with
`docker compose exec web` against a running stack
([local-docker.md](local-docker.md)). None of the sets needs Clerk keys
([pipeline.md](pipeline.md#credentials)).

## Before each commit

A pre-commit hook runs the quick checks, so a slip shows up before the commit
exists rather than in CI. Install it once per clone, from the root, after
`uv sync`:

```sh
uv run prek install
```

[prek](https://github.com/j178/prek) reads the hooks from
`.pre-commit-config.yaml`:

| Hook | Runs when a commit changes |
| --- | --- |
| [Docs Check](#the-docs-check) | Anything |
| ruff check, ruff format, and mypy for `scripts/` and `backend/` | Python files or their settings |
| [Biome](#web-application)'s format check and lint | Files in `frontend/` |

The hooks check what is staged, and only report: fix the file, `git add` it and
commit again. To run them all on every file, run:

```sh
uv run prek run --all-files
```

The rest of `verify` is slower, or needs the database, so it isn't in the hook.
CI is still the check that counts: `git commit --no-verify` skips the hook, and
it runs only in clones where someone installed it.

The Biome hook runs the copy that `docker compose run --rm deps` installs, so run
`deps` again after its version changes.

Git worktrees share the hook, so install it once for all of them. Each has its own
packages: the hook installs the Python ones by itself, but run `deps` in a new
worktree before committing a frontend change there.

## Test suites

A test file's name decides whether it runs:

- **In the frontend, a file named `*.test.ts` or `*.test.tsx` is a test.** Its
  name matches the glob in the package's test script, so there is no list to add
  it to. These run on Node's built-in `node:test` runner through `tsx`, and use
  JSDOM where they need browser APIs.
- **In Python, a file named `test_*.py` is a test**, and so is each function in it
  named `test_*`. It goes in `backend/tests/` or the root `scripts/tests/`. These
  run on [pytest](https://docs.pytest.org/).
- **Only tests have test-like names.** Code that supports the tests is named
  after what it does, such as `backend/tests/database.py`.

### API server

The API's checks run on the host with [uv](https://docs.astral.sh/uv/), against
the `db` service. Install the packages with `uv sync` from the root, not from
`backend/`: there, uv 0.13 and later install only what the API needs, without
pytest, mypy and ruff. Then, from `backend/`:

```sh
uv run pytest
uv run mypy                                   # typecheck
uv run ruff check --fix && uv run ruff format # lint and format
```

The tests create a database of their own, `welltutored_test`, apply every
migration to it, and drop it at the end. They never use the application's
database: they stop if `TEST_DATABASE_URL`, which names another one, is the same
as `DATABASE_URL` or has no `_test` in its name.

Each test's changes are undone when it ends, so a test creates every row it
needs and cleans nothing up. The fixtures in `backend/tests/conftest.py` do the
common parts: `client` calls the API without a server, `make_tutor` and
`make_account` add rows, and `sign_in` makes later requests come from a Clerk
user without calling Clerk.

Two tests guard files that have to follow the code: `test_migrations.py` fails
when a table's class has a change with no
[migration](schema-changes.md#write-a-migration), and `test_openapi.py` when the
[contract](api-contract.md) is out of date.

### Web application

Run the Well Tutored web tests with:

```sh
pnpm test
```

React components are rendered either into JSDOM or to static markup. Network
and query behaviour is supplied by test doubles rather than making real
production requests.

The command runs the tests with `tsx`, which doesn't read Vite's config, so when
adding a web test:

- Keep `--tsconfig tsconfig.json`, which resolves the `@/*` aliases and
  compiles JSX without importing `React`.
- Put the JSDOM window, its event constructors, `location`, `history`, and the
  window event listener functions on `globalThis` before importing
  `react-dom/client` or rendering a Wouter page. Importing ReactDOM first makes
  it fall back to its legacy input events, and Wouter fails without the
  globals.
- Keep `--test-concurrency=1`: the suites share process-wide globals. Let
  async error states settle inside `act` with a short timer rather than a
  single microtask, or React Query's cache timers can leave the runner looking
  hung.

[Biome](https://biomejs.dev) formats and lints the frontend, with its settings in
`frontend/biome.json`. `verify` fails when a file isn't formatted, and on any
lint error or warning. To format everything, then lint, run:

```sh
pnpm run format
pnpm run lint
```

`pnpm run lint --write` also makes the fixes Biome considers safe. Lint uses
Biome's recommended rules, with these settings:

- **The React rules are turned on by name.** Biome turns them on by itself only
  while the config changes no other rule.
- **`noRedundantRoles` is off.** Safari stops announcing a `<ul>` as a list when
  it has no bullets, and `role="list"` brings that back.
- **`noNonNullAssertion` is off in tests**, where a `!` that is wrong fails the
  test anyway.

Where one line has a good reason to break a rule, put a
`biome-ignore` comment with the reason above it. Lint fails on one that is no
longer needed.

Biome leaves out the generated API code, which has to match what Orval writes, and
Markdown, because CI doesn't run the frontend's checks on a change to Markdown
files alone. Its version is pinned exactly, since a new one can format
differently or add rules: when you upgrade it, reformat and fix what it finds in
the same pull request.

`.git-blame-ignore-revs` lists the commits that only reformat code, and GitHub's
blame view skips them. To make `git blame` skip them too, run this once per clone:

```sh
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

### Repository scripts

The Python scripts in the root `scripts/` have the same three tools as the API.
Install the packages as [above](#api-server), then, from the root:

```sh
uv run pytest
uv run mypy
uv run ruff check --fix scripts && uv run ruff format scripts
```

They need no database. The folder a command runs from decides which code it
checks: from the root pytest and mypy cover only `scripts/`, and from `backend/`
only the backend, because each folder's `pyproject.toml` has its own settings
for them.

The tests of the HTTP smokes run each one against small servers on your computer,
healthy and broken, without a running site. The two browser smokes need Chrome,
so their tests cover only what needs none: the settings they refuse, and which
requests the Enquiry Smoke keeps from the site. pytest doesn't run the
[smoke checks](smoke-checks.md) themselves.

## The Docs Check

The [Docs Check](../GLOSSARY.md#delivery) runs from the root:

```sh
uv run python -m scripts.docs_check
```

It is a step of CI's `verify` job on every pull request, so a broken doc blocks
the merge. It needs only Python's standard library. It parses `README.md`,
`CONTRIBUTING.md`, `GLOSSARY.md`, everything under `docs/`, and the workflows in
`.github/workflows/`, and fails when:

- a `pnpm` command names a script that isn't in `frontend/package.json`. In a
  workflow, it reads the `run:` steps;
- a `python -m scripts.…` command names a module that isn't in the root `scripts/`
  or in `backend/scripts/`;
- a local link, or its `#anchor`, doesn't resolve;
- a file named in backticks isn't in the repository. A short path such as
  `routes/workspace.py` counts when some file's path ends with it;
- a guide (`README.md`, `CONTRIBUTING.md` or a page at the top level of
  `docs/`) doesn't open with a line of prose saying who it is for: not a
  heading, list, table, quote, image or code. ADRs and `docs/agents/` follow
  their own templates.

It also reads the code, TypeScript and Python, skipping tests and generated
code, and fails when:

- the code reads an environment variable by name that
  [configuration.md](configuration.md) doesn't name;
- a code, config or workflow comment, or a Python docstring, names a doc, or a
  doc's heading, that doesn't exist.

## The API codegen check

Orval generates the React Query hooks in `frontend/src/client/generated` from
`backend/openapi.json` ([api-contract.md](api-contract.md)). `verify` runs

```sh
pnpm run api-codegen:check
```

which runs `frontend/orval.config.ts`, regenerating the folder it names, and fails if the result differs from the
files in the working tree, listing each file that changed, appeared or
disappeared. It catches a contract change that nothing compiles against yet, such
as a new `maxLength` or a field made required, which typecheck can't. The fix
is the command the failure names:

```sh
scripts/generate-client.sh
```

then commit the result. The check puts the folder back as it was
afterwards, so it never edits files itself. An Orval upgrade that changes the
output's formatting trips it too; regenerate in the upgrade's pull request.

`backend/openapi.json` is itself generated, from the Python code. A test in
[the API's suite](#api-server), `backend/tests/scripts/test_openapi.py`, checks that it is
up to date, so `docker compose run --rm verify-frontend` doesn't.

## Bundle size

The Well Tutored Vite build enables Tailwind's production Lightning CSS
optimisation. The remaining global CSS is intentional: Tailwind preflight,
theme variables, utilities used by both public and authenticated routes,
motion states, and registered custom properties are shared so route
transitions don't flash unstyled content. The authenticated route's separate
CSS chunk is small, and further savings would require splitting shared styles
and reintroducing them during navigation.

`frontend/scripts/verify-css-build.mjs` holds a size budget for the primary
stylesheet, set about 7% above its size in October 2026 so that growth is a
decision rather than drift. `pnpm run verify` checks it after the build. To
check the budget alone, run `pnpm run build` followed by
`pnpm run check:css-size`; the script prints the current size.

For the JavaScript, run `pnpm run report:bundle-size`. It builds the
frontend, then reads the chunk report that a plugin in
`frontend/vite.config.ts` writes on every build, and prints each chunk's raw
and gzip size, marked as entry or lazy, followed by the twenty largest modules
in the entry chunk and in any chunk that imports more than one other. Unlike
`check:css-size` it has no budget, and nothing runs it in CI: it is for looking
into a size change by hand.

## Before a pull request

[CONTRIBUTING.md](../CONTRIBUTING.md#prepare-a-pull-request) has what
has to pass. While working, run the affected package's suite first; it is
faster.
