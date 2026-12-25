# The backend is FastAPI, beside a TypeScript frontend

The API is Python: FastAPI, with SQLModel for the tables and queries. The
frontend and `scripts/` stay in TypeScript. It replaces an Express and Drizzle
backend that worked, and visitors gain nothing from the change.
[ADR-0006](0006-python-tooling-at-the-root.md) moves `scripts/` to Python.

## Why

The Owner reviews and debugs every change, and Python is the language they know
best. Most code here is written by Claude, so what matters is how well the
person approving it can read it. The cost accepted is two languages, two
toolchains and two lockfiles in one repo.

The Owner wrote one route as a trial before deciding
([#249](https://github.com/sumau/welltutored/issues/249)).

## Considered options

- **Stay on Express.** No work and no risk, but the Owner would go on approving
  code they read less well.
- **Learn FastAPI on a side project.** It wouldn't have held their interest, and
  this backend would be no easier to review.
- **Move route by route, with Python and Node both in production.** Smaller
  steps, but it needs a proxy that preserves Clerk's cookies, and two runtimes to
  deploy, for about 30 operations. The port is built on a branch and switched
  once instead.

## Consequences

- FastAPI writes the API contract from the route code. There is no hand-written
  spec, and the frontend's hooks are generated from FastAPI's.
- A response has its own class, separate from the table's, even where the two
  match. SQLModel allows one class for both, but then a private column added to
  a table would reach the public site without anyone choosing it.
- Only Workspace routes check for a Clerk session. The single origin in
  [ADR-0001](0001-single-origin-deployment.md) stands, but its consequence about
  mounting `clerkMiddleware` under `/api` no longer applies: the Python check
  never answers with a redirect.
