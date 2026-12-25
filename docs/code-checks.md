# Code checks

For whoever writes a test or reads a red `verify`: the checks that run against
the repository before a merge, and how to write a test. They are the test
suites, typecheck, build, Docs Check, API codegen check and CSS size budget that
`pnpm run verify` runs, and the [API's checks](#api-server), which are in Python
and run separately. Checks against a running site are in
[smoke-checks.md](smoke-checks.md).

To run everything CI's `verify` job does, run both:

```sh
docker compose run --rm verify   # the frontend, the scripts and the docs
```

and, from `backend/`, the [API's checks](#api-server).

The `pnpm` commands on this page run inside the containers: prefix them with
`docker compose exec web` against a running stack
([local-docker.md](local-docker.md)). Neither set needs Clerk keys
([pipeline.md](pipeline.md#credentials)).

## Test suites

A test file's name decides whether it runs:

- **In the frontend, a file named `*.test.ts` or `*.test.tsx` is a test.** Its
  name matches the glob in the package's test script, so there is no list to add
  it to. These run on Node's built-in `node:test` runner through `tsx`, and use
  JSDOM where they need browser APIs.
- **In the backend, a file named `test_*.py` is a test**, and so is each function
  in it named `test_*`. These run on [pytest](https://docs.pytest.org/).
- **Only tests have test-like names.** Code that supports the tests is named
  after what it does, such as `backend/tests/database.py`.

The exception is `scripts/`, where each folder is one standalone tool and its
package script names that tool's test files.

### API server

The API's checks run on the host with [uv](https://docs.astral.sh/uv/), against
the `db` service. Install the packages with `uv sync` from the root. Run from
`backend/`, it leaves out pytest, mypy and ruff, which the root `pyproject.toml`
lists, and removes them if they are there. Then, from `backend/`:

```sh
uv run pytest
uv run mypy                                   # typecheck
uv run ruff check --fix && uv run ruff format # lint and format
```

CI's `verify` job runs the same checks after `pnpm run verify`.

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
pnpm --filter @welltutored/frontend test
```

React components are rendered either into JSDOM or to static markup. Network
and query behaviour is supplied by test doubles rather than making real
production requests.

The command runs the tests with `tsx`, which has neither Vite's aliases nor
its JSX transform, so when adding a web test:

- Keep `--tsconfig tsconfig.json`, which resolves the `@/*` aliases, and
  import `React` explicitly in test files and the components they render.
- Put the JSDOM window, its event constructors, `location`, `history`, and the
  window event listener functions on `globalThis` before importing
  `react-dom/client` or rendering a Wouter page. Importing ReactDOM first makes
  it fall back to its legacy input events, and Wouter fails without the
  globals.
- Keep `--test-concurrency=1`: the suites share process-wide globals. Let
  async error states settle inside `act` with a short timer rather than a
  single microtask, or React Query's cache timers can leave the runner looking
  hung.

### Repository scripts

The script package has two test suites, both run by `verify`:

```sh
pnpm --filter @welltutored/scripts run test:smoke
pnpm --filter @welltutored/scripts run test:docs
```

The smoke-check tests validate the logic of the scripts in
[smoke-checks.md](smoke-checks.md), without a running site: target selection,
the waiver flags in both directions, redirect protection, timeout handling, and
healthy responses against a local fixture. The documentation tests cover
[the Docs Check](#the-docs-check).

## The Docs Check

The [Docs Check](../GLOSSARY.md#delivery), `pnpm run docs:check`, runs as part
of `pnpm run build`, so a broken doc fails CI's `verify` job and blocks the
deploy. It parses
`README.md`, `CONTRIBUTING.md`, `GLOSSARY.md`, everything under `docs/`, and
the `run:` steps of `.github/workflows/*.yml`, and fails when:

- a `pnpm` command names a script that doesn't exist;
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
pnpm --filter @welltutored/frontend run api-codegen:check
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
up to date, so `docker compose run --rm verify` doesn't.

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
check the budget alone, run
`pnpm --filter @welltutored/frontend run build` followed by
`pnpm --filter @welltutored/frontend run check:css-size`; the script prints the
current size.

For the JavaScript, run
`pnpm --filter @welltutored/frontend run report:bundle-size`. It builds the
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
