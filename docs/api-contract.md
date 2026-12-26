# The API contract

For whoever adds or changes an API endpoint: where the contract between the
frontend and the backend is written down, what is generated from it, how forms
use it, and the steps for changing it.

The contract is not the database schema. The contract is what the browser sends
and receives; the schema is what is stored. Changing one doesn't change the
other. If what is stored changes too, it also needs a
[database migration](schema-changes.md).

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
  spec --> orval["Orval<br/>frontend/orval.config.ts"]
  orval --> hooks["React Query hooks<br/>frontend/src/client/generated"]
  hooks -- "requests via" --> fetch["custom-fetch.ts<br/>(written by hand)"]
  test["test_openapi.py"] -. "compares with the code" .-> spec
  check["API codegen check"] -. "regenerates and compares" .-> hooks
```

Two checks keep the chain whole: `backend/tests/scripts/test_openapi.py` fails when the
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

## Change an endpoint

1. Change the route or its classes in `backend/app/api`.
2. From the root of the repository, on the host, run:

   ```sh
   scripts/generate-client.sh
   ```

   It writes the contract from the Python code, then generates the hooks from
   the contract and typechecks the frontend.
3. Fix what typecheck reports. If a form for the endpoint validates with
   hand-written Zod (see [Forms](#forms)), update its schema to match:
   typecheck can't see a changed rule such as a new `max_length`.
4. Commit the contract, the generated code and the hand-written changes
   together.

## Forms

A form sends what someone typed to the API through a **mutation**: React
Query's name for a hook that changes data, such as `useCreateEnquiry`, as
opposed to one that only reads, such as `useListResources`.

The Workspace forms also check what was typed before sending it, with
[Zod](https://zod.dev/) schemas written by hand:

- `frontend/src/pages/workspace/ResourceEditor.tsx`: a tutor writes or edits
  a resource.
- `frontend/src/pages/workspace/Profile.tsx`: a tutor edits their profile.
- `frontend/src/pages/workspace/ServiceEditor.tsx`: a tutor adds or edits a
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

## Why the generator lives in `frontend`

The hooks are frontend code, so what makes them is too: Orval, its config
`frontend/orval.config.ts`, and
[the API codegen check](code-checks.md#the-api-codegen-check). All they need
from the backend is the contract. `scripts/generate-client.sh` sits outside both
because it runs both: Python on the host, then Orval in its container.

Where the config says `workspace`, that is Orval's word for an output folder,
not the [Workspace](../GLOSSARY.md#the-private-area).
