# Repository tooling is Python, at the root

The smoke checks and the Docs Check are Python, in the root `scripts/`. The root
`pyproject.toml` makes the repository one uv workspace, with `backend` as its
only member, and lists the tools: ruff, mypy, pytest and what the smokes need.
There is one `uv.lock` and one `.venv`, both at the root. The move is made in the
steps of [#266](https://github.com/sumau/welltutored/issues/266).

This changes one sentence of [ADR-0004](0004-fastapi-backend.md), which kept
`scripts/` in TypeScript. The rest of it stands.

## Where a script goes

- **One that imports `app` goes in `backend/scripts/`.** So `openapi.py` and
  `seed.py` stay there.
- **One that covers the whole repository, or checks the site from outside, goes in
  the root `scripts/`.** So `generate-client.sh`, which runs both the backend's half
  and the frontend's, stays there. The smokes never import `app`: they stay
  independent of the code they check.

## Why

The reason is ADR-0004's: the Owner reviews every change, and reads Python best.
The scripts were in TypeScript only because the backend was. None of them
imports frontend code, so Node is left to the frontend.

One workspace means one set of tool versions, and one environment to install.
FastAPI's [full-stack template](https://github.com/fastapi/full-stack-fastapi-template)
is laid out the same way.

## Considered options

- **Leave the scripts in TypeScript.** No work, but the checks that guard every
  deploy would stay the code the Owner reads least well.
- **Put everything in `backend/scripts/`.** One folder and no workspace, but the
  backend would then list what the smokes need, and hold checks that aren't
  about it.

## Consequences

- The backend's packages and the tools resolve together, so one lockfile change
  can touch both.
- The production image has to leave the tools out. `docker/Dockerfile` installs
  only the backend's packages, with `--package welltutored-backend --no-dev`.
