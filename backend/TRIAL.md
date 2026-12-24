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

1. **Model.** Add `Service` to `app/models.py`.
   From `src/models/services.ts`; style from `WorkspaceAccount`.
   The enums already exist in `app/domain/services.py`.
2. **Query.** Create `app/crud/services.py`: every Service of one tutor id.
   From `listTutorServices` in `src/crud/services.ts`; there is a `select` in
   `tests/api/test_deps.py`.
3. **Dependency.** In `app/api/deps.py`, answer "which tutor is this?" with a
   tutor id, or a 403. From `requireApproved` and `ownTutorId` in
   `src/api/deps.ts`; style from `get_clerk_user_id`, which you build on.
4. **Route.** Create `app/api/routes/workspace_services.py`, with a response
   class based on `ApiModel` (`app/api/schemas.py`), and join its router on in
   `app/main.py`. From the `router.get` in `src/api/routes/workspace-services.ts`
   and `toWorkspaceService` in `src/api/presenters/service-presenter.ts`.
   `in_service_order`, `has_ended` and `uk_today` are ready to use.
5. **Test.** Create `tests/api/routes/test_workspace_services.py`, using the
   fixtures in `tests/conftest.py`. Worth covering: signed out is 401, a pending
   account is 403, an account with no tutor is 403, another Tutor's Services
   don't appear, and an ended one says so.

You can write the test before the route if you prefer.

## Left out on purpose

- An unknown Clerk user gets no account created for them, as Express would do.
  Answer 403.
- The Express server is unchanged, and the frontend still calls it.
