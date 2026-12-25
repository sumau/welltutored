# Well Tutored

Well Tutored helps families find women tutors and send named-tutor enquiries.
[Tutors](GLOSSARY.md#the-public-site) maintain their profiles and the resources
they write in the private [Workspace](GLOSSARY.md#the-private-area).

The public site presents women tutors, their expertise and availability.
Visitors can open a tutor profile and submit a named-tutor enquiry. Resources
are hidden from visitors while a feature switch is off
([docs/architecture.md](docs/architecture.md#public-website)). In the Workspace,
a tutor edits their own profile and resources and sees their enquiries, and
the [Owner](GLOSSARY.md#the-private-area) also manages every tutor profile and
approves accounts.

This file is for developers: it gets the project running locally and points to
the doc for each task.

## Quick start

The database and the frontend run in containers, and the API on the host. You need
Docker with Compose v2, and [uv](https://docs.astral.sh/uv/).

To set up and start the stack, run:

```
cp .env.example .env
docker compose run --rm deps        # install dependencies
docker compose up -d db
docker compose run --rm migrate     # create the tables
docker compose up -d web

uv sync                             # install the Python packages and tools
uv run prek install                 # run the quick checks before each commit
cd backend
uv run python -m scripts.seed       # add illustrative tutors, resources and Services
uv run fastapi dev app/main.py
```

Open <http://localhost:5173>. The placeholder Clerk key in `.env` is
enough to browse the public site. To sign in to `/workspace`, replace it with
real Clerk development keys.

The checks to run before a pull request are in
[docs/code-checks.md](docs/code-checks.md). CI also runs smokes against the production image; see
[docs/pipeline.md](docs/pipeline.md).

## Find the right doc

**Merging to `main` deploys to production**, so read CONTRIBUTING before
opening a pull request. Each task has one doc to start from:

| I want to… | Read |
| --- | --- |
| Run it locally | [docs/local-docker.md](docs/local-docker.md) |
| Make and ship a change | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Write or fix a test | [docs/code-checks.md](docs/code-checks.md) |
| Understand a red check | [docs/pipeline.md](docs/pipeline.md) says which check it is; [docs/code-checks.md](docs/code-checks.md) or [docs/smoke-checks.md](docs/smoke-checks.md) explains it |
| Change the API | [docs/api-contract.md](docs/api-contract.md) |
| Change the schema | [CONTRIBUTING.md](CONTRIBUTING.md#schema-changes)'s Schema changes, then [docs/schema-changes.md](docs/schema-changes.md) |
| Set up, add or upgrade a Claude Code skill | [CONTRIBUTING.md](CONTRIBUTING.md#claude-code-skills)'s Claude Code skills |
| Undo a bad deploy | [docs/pipeline.md](docs/pipeline.md#roll-back-a-deploy)'s Roll back a deploy |
| Change a setting or the domain | [docs/configuration.md](docs/configuration.md) |
| Understand how it fits together | [docs/architecture.md](docs/architecture.md), then [docs/adr/](docs/adr/) for why |
| Understand where a value comes from, or when visitors see a change | [docs/data-model.md](docs/data-model.md) |
| Rebuild production from nothing | [docs/first-deploy.md](docs/first-deploy.md) |
| Look up a term | [GLOSSARY.md](GLOSSARY.md) |

## Stack

The project is built with:

- Frontend: TypeScript 7.0, React 19, Vite 8, Wouter (routing), React Query
- UI: Tailwind CSS 4, Radix UI primitives in `frontend/src/components/ui`
- Authentication: Clerk, in both the frontend and the API
- API: Python 3.14, FastAPI
- DB: PostgreSQL + SQLModel, with Alembic for migrations
- API codegen: Orval, from the OpenAPI contract FastAPI generates ([docs/api-contract.md](docs/api-contract.md))
- Tooling: uv for Python; pnpm on Node.js 24 for the frontend

## Layout

| Path | What it holds |
| --- | --- |
| `frontend` | React + Vite frontend: public directory, tutor and resource pages, enquiry flow, auth screens, and private workspace |
| `frontend/package.json` | Its packages and `pnpm` commands. Beside it are `pnpm-lock.yaml`, their exact versions, and `pnpm-workspace.yaml`, the settings for installing them |
| `frontend/src/index.css` | Editorial visual system and theme tokens |
| `frontend/src/client` | Generated React Query hooks and the fetch they use |
| `backend` | FastAPI backend, which also serves the frontend build |
| `backend/openapi.json` | API contract, generated from the Python code; source for the generated hooks |
| `backend/app/api` | Routes, request checks and response shapes |
| `backend/app/crud` | Every database query |
| `backend/app/domain` | Rules with no database or HTTP in them |
| `backend/app/models.py` | The database tables |
| `backend/app/core` | Settings, database connection, Clerk, logging |
| `backend/migrations` | Schema changes, one file each |
| `backend/scripts` | Commands for developers: write `backend/openapi.json`, add sample content to a local database |
| `backend/tests` | Backend tests, mirroring `backend/app` and `backend/scripts` |
| `pyproject.toml` | Python tools for the whole repository and their settings. It makes the repository one uv workspace, so `uv.lock` and `.venv` are here too, not in `backend` |
| `scripts` | What covers the whole repository: the Docs Check, the smoke checks, their tests, the script that regenerates the frontend's API code, and the one that runs Biome before a commit |

What each backend folder is for is in
[docs/architecture.md](docs/architecture.md#backend-layout).

## Commands

On the host, from `backend/`:

- `uv run fastapi dev app/main.py` — run the API server
- `uv run pytest` — run its tests, after a `uv sync` from the root ([docs/code-checks.md](docs/code-checks.md#api-server))

On the host, from the root:

- `uv run python -m scripts.docs_check` — run the [Docs Check](docs/code-checks.md#the-docs-check)
- `scripts/generate-client.sh` — regenerate the API contract and the frontend's hooks ([docs/api-contract.md](docs/api-contract.md))
- `docker compose run --rm migrate` — apply migrations to the local database ([docs/schema-changes.md](docs/schema-changes.md) has the live one)

Inside the containers, prefixed with `docker compose exec web`:

- `pnpm run typecheck` — typecheck the frontend
- `pnpm run build` — build the frontend, without a typecheck

The test commands are in [docs/code-checks.md](docs/code-checks.md), and the
smoke checks in [docs/smoke-checks.md](docs/smoke-checks.md).

The Vite config defaults `PORT` and `BASE_PATH`; compose overrides `PORT`
([docs/configuration.md](docs/configuration.md)).

## Architecture

One container serves the frontend and the API from one origin
([ADR-0001](docs/adr/0001-single-origin-deployment.md)). The public site needs
no account; Clerk gates only the Workspace. The routes and API
boundaries are in [docs/architecture.md](docs/architecture.md), the tables and
publishing rules in [docs/data-model.md](docs/data-model.md), and every
decision a reader will question has an ADR in [docs/adr/](docs/adr/).
