# FastAPI trial: your part

Build `GET /api/workspace/services`: the signed-in Tutor's own Services.
The decisions and the pass/fail rule are in
[#249](https://github.com/sumau/welltutored/issues/249). Stop at 2 hours.

## Commands

Python runs on the host with uv; only the database is in Docker. From `backend/`:

    docker compose up -d db                 # once
    uv sync                                 # once; creates .venv
    uv run pytest
    uv run mypy
    uv run ruff check --fix && uv run ruff format
    uv run fastapi dev app/main.py          # http://localhost:8000/api/docs

Point your editor at `backend/.venv/bin/python`.

## Steps

Each step names the TypeScript to port and the Python to copy the style from.

- [x] **1. Model:** `Service` in `app/models.py`
  - From `src/models/services.ts`; style from `WorkspaceAccount`.
- [x] **2. Query:** every Service of one tutor id
  - From `listTutorServices` in `src/crud/services.ts`; there is a `select` in
    `tests/api/test_deps.py`.
  - [x] Create `app/crud/services.py`
- [x] **3. Dependency:** "which tutor is this?", in `app/api/deps.py`
  - From `requireApproved` and `ownTutorId` in `src/api/deps.ts`; style from
    `get_clerk_user_id`, which you build on.
  - [x] Find the account for the Clerk user id; 403 if there isn't one
  - [x] 403 if the account is pending
  - [x] 403 if it has no tutor
  - [x] Otherwise return the tutor id
- [ ] **4. Route:** `GET /api/workspace/services`
  - From the `router.get` in `src/api/routes/workspace-services.ts`, and
    `toWorkspaceService` in `src/api/presenters/service-presenter.ts`.
  - [x] Create `app/api/routes/workspace_services.py`
  - [x] Response class based on `ApiModel` (`app/api/schemas.py`)
  - [x] Order with `in_service_order`; set `ended` with `has_ended` and `uk_today`
  - [x] Join its router on in `app/main.py`
  - [ ] See it listed at <http://localhost:8000/api/docs>
- [x] **5. Test:** `tests/api/routes/test_workspace_services.py`
  - Use the fixtures in `tests/conftest.py`.
  - [x] Signed out is 401
  - [x] A pending account is 403
  - [x] An account with no tutor is 403
  - [x] Another Tutor's Services don't appear
  - [x] An ended Service says so
- [ ] **6. Finish**
  - [x] `pytest`, `mypy` and `ruff` all pass
  - [ ] You can explain the route without help
  - [ ] Record the decision on #249, continue or stop, by 2027-01-10

You can write the test before the route if you prefer.

## Left out on purpose

- An unknown Clerk user gets no account created for them, as Express would do.
  Answer 403.
- The Express server is unchanged, and the frontend still calls it.
- `tutor_id` has no `foreign_key`, because there is no `Tutor` class for it to
  point at. Postgres still enforces it. The full port adds it.
