# AGENTS.md

## Read this first

[README.md](README.md) covers the project: stack, commands, layout, and which
doc to read for each task. [CONTRIBUTING.md](CONTRIBUTING.md) covers how a
change is made, checked, merged and shipped, and it applies to coding agents as
much as to anyone. Read both before making changes.

Keep it that way. Facts about the project go in those two files, not here. This
file covers only what differs when working through a coding agent.

## Running things here

The API and the Python scripts run on the host with uv. Everything else runs in
containers: there is no host Node, pnpm, or PostgreSQL.
[docs/local-docker.md](docs/local-docker.md) has the full workflow; the short
version:

```
docker compose up -d db web        # http://localhost:5173
docker compose run --rm migrate    # apply migrations to the local database
docker compose run --rm verify     # frontend checks and the smokes' tests
uv run python -m scripts.docs_check            # the Docs Check
cd backend && uv run fastapi dev app/main.py   # the API
```

The Python checks are in [docs/code-checks.md](docs/code-checks.md).

So the `pnpm` commands in `README.md` are correct but need a prefix: `docker
compose exec web <command>` against a running service, or `docker compose run
--rm web <command>` for a one-off.

## Never merge

Do not run `gh pr merge`: merging to `main` deploys to production, and the user
merges. Open the pull request, and when it is ready, say so.

## This file is not validated

The Docs Check covers `README.md`, `CONTRIBUTING.md`, `GLOSSARY.md` and `docs/`,
but not this file. Claims here are unverified, so keep them few.

## Agent skills

### Issue tracker

Issues live as GitHub issues in `sumau/welltutored`, driven by the `gh` CLI.
See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage roles, each label string equal to its role name.
See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root.
See `docs/agents/domain.md`.
