# Well Tutored architecture

For whoever needs to know how the code fits together: routes, authentication,
and API boundaries. How the tables relate, where values come from and when
visitors see a change are in [data-model.md](data-model.md). Why the less
obvious decisions were made is in [adr/](adr/).

## Overview

The application has two user-facing surfaces: the public website and the
private [Workspace](../GLOSSARY.md#the-private-area). Routes are defined in
`frontend/src/app/route-map.ts`.

One container serves both the React frontend and the FastAPI backend from the same
origin, so the browser treats them as one site
([ADR-0001](adr/0001-single-origin-deployment.md)). In production it runs on
Fly.io ([pipeline.md](pipeline.md)). Only the API talks to the PostgreSQL
database, through SQLModel. The frontend's API calls are
[generated from the backend's code](api-contract.md), which keeps the two sides
in step.

Nothing alerts on errors. The API writes its errors to its log, which Fly
collects and `flyctl logs` shows. Errors in the browser go nowhere: a failed
request shows a message on the page, and only a crash caught by the error
boundary is also logged to the browser console.

### Runtime: where a request goes

In this diagram, each solid arrow is a request, pointing from whoever sends
it; the reply comes back along the same arrow.

```mermaid
flowchart LR
  classDef person fill:#fde68a,stroke:#b45309,stroke-width:2px,color:#1f2937
  classDef external fill:#e5e7eb,stroke:#6b7280,stroke-width:2px,color:#1f2937

  visitor(["👤 Visitor"]) --> public
  tutor(["👤 Tutor/owner"]) --> workspace

  subgraph browser["Browser: React app"]
    public["Public website<br/>(never loads Clerk)"]
    workspace["Private Workspace<br/>(lazy-loaded with Clerk)"]
  end

  subgraph hosted["Hosted services"]
    clerk["Clerk"]
    db[("PostgreSQL<br/>(Neon in production)")]
    logs["Fly logs<br/>(read by hand)"]
  end

  workspace -- "sign in" --> clerk

  subgraph container["Container: one origin<br/>(Fly.io in production)"]
    static["Frontend build<br/>(static files)"]
    api["FastAPI under /api<br/>Clerk session check, Pydantic validation"]
  end

  public -- "/api/*: public reads,<br/>enquiries" --> api
  workspace -- "/api/*: session cookie" --> api
  browser -- "every other path:<br/>page loads" --> static
  api -- "SQLModel" --> db
  api -. "errors and warnings" .-> logs

  class visitor,tutor person
  class clerk,db,logs external
```

Two things answer before either box. A request on any host other than the
[Public Origin](../GLOSSARY.md#delivery) gets a 301 to it, and an unknown
`/api` path gets a JSON 404 rather than the frontend's page.

## Public website

The React app serves the public experience: the
[Directory](../GLOSSARY.md#the-public-site) on `/`, published tutor profiles,
the resource library and the enquiry form.

The resource routes (`/resources` and `/resources/:slug`), and every link to
them, exist only while
`PUBLIC_RESOURCES_ENABLED` in `frontend/src/lib/features.ts` is on. While it is
off, visitors see no resources; tutors still write and publish them in the
Workspace.

Public pages use the shared `Shell` for navigation, footer, policy dialogs, and
the public visual language. Public API handlers live in
`tutors.py`, `resources.py`, `services.py`, `subjects.py` and `enquiries.py`, in
`backend/app/api/routes`.

## Authentication

Clerk provides the sign-in and sign-up pages:

- `/sign-in` — sign-in flow (including Clerk's nested flow paths)
- `/sign-up` — sign-up flow (including Clerk's nested flow paths)

Public visitors never load Clerk. `App.tsx` reads the path with
[Wouter](https://github.com/molefrog/wouter), the browser-side router, and
lazy-loads `PublicApp` or `AuthenticatedApp` to match. Only the authenticated
side brings in Clerk, its themes, and the Workspace routes. Keep public route modules, shared
providers, and route metadata free of Clerk imports, or Clerk lands in the
public bundle.

Browser API requests use Clerk's same-origin session cookies; bearer-token
wiring is reserved for mobile clients.

The server looks for a session only on Workspace requests. A public route never
asks, so it works whatever cookies the browser sends. A Workspace request is
turned away at the first of these checks it fails:

- `require_trusted_origin` in `backend/app/api/request_origin.py`, which
  `routes/workspace.py` puts on every Workspace route, returns a 403 for a
  change (anything but `GET`, `HEAD` or `OPTIONS`) sent from another site.
- `get_current_account` in `backend/app/api/deps.py` returns a 401 with no
  session and a 403 for an account without a verified email address.
- `get_approved_account` returns a 403 for an account still awaiting approval,
  and `get_owner_account` a 403 for anyone but the Owner. `/api/workspace/me`
  asks for neither, so an account awaiting approval can still load the
  Workspace and see that it is waiting.

A route asks for the account it needs in its arguments, as `CurrentAccount`,
`ApprovedAccount` or `OwnerAccount`, and FastAPI runs the matching checks before
the route.

## Private Workspace

Workspace routes, all under `/workspace`, are protected by the checks in
[Authentication](#authentication). A Tutor edits their own profile, Services and
resources and sees their enquiries; the
[Owner](../GLOSSARY.md#the-private-area) also manages every tutor profile, can
edit any resource and approves accounts. Only the Tutor a Service belongs to
can edit it. When visitors see an edit is in
[data-model.md](data-model.md#when-visitors-see-a-change).

`/workspace/articles/new` and `/workspace/articles/:id` remain compatibility
aliases and redirect to the canonical resource URLs. Workspace Accounts are
stored in the `workspace_accounts` table.

## Backend layout

The backend follows the shape of the
[full-stack FastAPI template](https://github.com/fastapi/full-stack-fastapi-template).
A request passes through the folders in `backend/app` in one direction.

### Inside the API: one request through `backend/app`

```mermaid
flowchart LR
  request(["Request to /api"]) --> app["main.py<br/>middleware"]
  app --> deps["api/deps.py<br/>account and role"]
  deps --> routes["api/routes<br/>status codes"]
  routes --> crud["crud<br/>queries"]
  routes --> domain["domain<br/>rules"]
  routes --> presenters["api/presenters.py<br/>response shapes"]
  deps --> crud
  crud --> models["models.py<br/>tables"]
  crud --> pg[("PostgreSQL")]
  presenters --> domain

  classDef external fill:#e5e7eb,stroke:#6b7280,stroke-width:2px,color:#1f2937
  class pg external
```

A typical Workspace request goes through the middleware in `main.py`, then the
checks its route asks for in `api/deps.py`. FastAPI also checks its body against
a class in `api/schemas.py`. Only then does the route in `api/routes` run, and
query through `crud`.

Each part of `backend/app` has one job:

- `main.py` — creates the app: the middleware in order, the shape of errors, the
  routes, then the frontend build.
- `api/routes` — one router per area, which `main.py` mounts under `/api` and
  `api/routes/workspace.py` splits further. Routes stay thin: call `crud` and
  `domain`, choose the status code, and present the response.
- `api/deps.py` — what routes ask for in their arguments: the database session,
  the signed-in Workspace Account and the role checks.
- `api/schemas.py` — what each request and response holds, which the
  [API contract](api-contract.md) is generated from.
- `api/presenters.py` — database rows to response bodies.
- `api/middleware.py`, `api/public_origin.py` and `api/request_origin.py` — the
  rules for every request: the Public Origin redirect, refusing other sites, the
  body size limit, and JSON for unexpected errors.
- `api/public_cache.py` — the `Cache-Control` header for public tutor,
  Service and ways-to-learn responses.
- `crud` — every database query, one module per area (tutors, resources,
  Services, enquiries, workspace accounts), including Workspace Account
  provisioning from Clerk and tutor assignment.
- `domain` — rules with no database or HTTP in them, such as
  publishability of resources and tutor profiles, slugs and accents.
- `models.py` — the tables, as SQLModel classes.
- `core` — settings (`config.py` names every environment variable the API
  reads), the database connection, Clerk, logging and serving the frontend
  build.

Beside `app`, `migrations` holds the
[schema changes](schema-changes.md) and `scripts` the commands a developer runs:
`seed.py` adds sample content, and `openapi.py` writes the
[contract](api-contract.md). Neither folder is in the production image.

Backend tests live in `backend/tests`, mirroring `app` and `scripts`. Frontend tests sit
next to the components they test.
