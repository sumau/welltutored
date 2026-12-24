# The API contract

For whoever adds or changes an API endpoint: where the contract between the
frontend and the backend is written down, what is generated from it, how forms
use it, and the steps for changing it.

## The contract is generated from Python

What each endpoint accepts and returns is written down in
`backend/openapi.json`, the **contract**: an
[OpenAPI](https://www.openapis.org/) document listing each path, its
parameters, its request body and its responses. Nobody edits it.
[FastAPI](https://fastapi.tiangolo.com/) builds it from the routes in
`backend/app/api/routes` and the classes in `backend/app/api/schemas.py`, which
are also what checks each request and response. So the contract can't promise
something the code doesn't do. This way round is called **code-first**.

The file is committed, although it is generated, for two reasons: a change to
the API shows up in a pull request's diff, and generating the frontend's code
doesn't need Python.

[Orval](https://orval.dev/) reads the contract and generates **React Query
hooks**, in `frontend/src/client/generated`.
[React Query](https://tanstack.com/query) is a library that fetches data
for React components and caches it. Each endpoint gets a hook, such as
`useListResources` or `useCreateEnquiry`, with its parameters and response
typed from the contract. Every hook sends its request through the **mutator**,
`frontend/src/client/custom-fetch.ts`: Orval's name for the hand-written
function that does the actual `fetch`, which is where error handling lives.

```mermaid
flowchart LR
  python["routes and schemas.py<br/>(written by hand)"] --> spec["backend/openapi.json"]
  spec --> orval["Orval<br/>scripts/api-codegen"]
  orval --> hooks["React Query hooks<br/>frontend/src/client/generated"]
  hooks -- "requests via" --> fetch["custom-fetch.ts<br/>(written by hand)"]
  test["test_openapi.py"] -. "compares with the code" .-> spec
  check["API codegen check"] -. "regenerates and compares" .-> hooks
```

Two checks keep the chain whole: `backend/tests/test_openapi.py` fails when the
contract is out of date with the Python, and
[the API codegen check](code-checks.md#the-api-codegen-check) fails when the
hooks are out of date with the contract. Typecheck then fails wherever the
frontend still expects the old shape. Nothing reads the contract at runtime, so
builds and deploys don't run Orval.

### Names

- A route's function names its hook: `list_tutors` becomes `useListTutors`. So
  renaming the function renames the hook. Where another function already has
  the name, the route sets `operation_id`, as `createEnquiry` does.
- A class in `schemas.py` names its type. `frontend/src/client/index.ts` gives
  a few of them the site's own name, such as `Tutor` for `PublicTutor`.
- Every error has the same body, `Error`, listed once for each endpoint as
  `default`.

## Until Express goes

The Express backend still serves the site, until FastAPI replaces it
([ADR-0004](adr/0004-fastapi-backend.md)). It has its own spec,
`backend/openapi.yaml`, written by hand. Orval generates
[Zod](https://zod.dev/) schemas from it, in `backend/src/api/schemas/generated`,
and the Express handlers check requests and responses with them. The hooks no
longer come from this spec, so a change to the API has to be made in both
backends, and nothing checks that they agree.

## Change an endpoint

1. Change the route or its classes in `backend/app/api`.
2. Write the contract, on the host, from `backend/`:

   ```sh
   uv run python -m app.openapi
   ```

3. Regenerate the hooks, inside the container
   ([local-docker.md](local-docker.md)). This also runs `pnpm run typecheck`:

   ```sh
   docker compose exec api pnpm --filter @welltutored/scripts run api-codegen
   ```

4. Fix what typecheck reports. If a form for the endpoint validates with
   hand-written Zod (see [Forms](#forms)), update its schema to match:
   typecheck can't see a changed rule such as a new `max_length`.
5. Until Express goes, make the same change in `backend/openapi.yaml` and the
   handler in `backend/src/api/routes`, before step 3. Then restart the API,
   which doesn't watch for changes: `docker compose restart api`.
6. Commit the contract, the generated code and the hand-written changes
   together.

## Forms

A form sends what someone typed to the API through a **mutation**: React
Query's name for a hook that changes data, such as `useCreateEnquiry`, as
opposed to one that only reads, such as `useListResources`.

The Workspace forms also check what was typed before sending it, with Zod
schemas written by hand:

- `frontend/src/pages/workspace/resource-editor.tsx`: a tutor writes or edits
  a resource.
- `frontend/src/pages/workspace/profile.tsx`: a tutor edits their profile.
- `frontend/src/pages/workspace/service-editor.tsx`: a tutor adds or edits a
  Service.
- `frontend/src/components/workspace/TutorFormDialog.tsx`: the Owner creates a
  draft tutor profile.

A form that does this imports `zod`, which is how to find a new one. Its rules
can drift from the contract, and the form's check only gives quicker feedback:
the server's check is the one that counts.

A form that must submit once guards itself with a ref as well as the
mutation's pending state, as `submissionInFlight` does in
`frontend/src/components/EnquiryForm.tsx`. A ref changes the moment it is set,
while the pending state changes only when React next redraws the form.
Keyboard activation can fire a second submit before that redraw, so the
pending state alone lets a duplicate through.

## Why the generator lives in `scripts`

Orval reads from one app and writes into the other, so it belongs to neither.
Its config,
`scripts/api-codegen/orval.config.ts`, sits in the tooling package next to
[the API codegen check](code-checks.md#the-api-codegen-check). The generated
code stays inside the app that imports, builds and deploys it, and `scripts`
never ships. The contract stays in `backend`, next to the code it is generated
from.

Where the config says `workspace`, that is Orval's word for an output folder,
not the [Workspace](../GLOSSARY.md#the-private-area).
