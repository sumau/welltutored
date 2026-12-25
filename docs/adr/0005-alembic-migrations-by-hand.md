# Schema changes are Alembic migrations, applied by hand

Each schema change is a migration file, reviewed in its pull request, and
applied by running `alembic upgrade head` by hand against the target database.
This supersedes [ADR-0002](0002-schema-by-deliberate-push.md), which had no
migration files. What it was protecting is kept: nothing applies the schema
automatically, and the Deploy pipeline deliberately does not.

## Why

Drizzle's `push` goes with the TypeScript backend
([ADR-0004](0004-fastapi-backend.md)), and Alembic is the migration tool for
SQLAlchemy, which SQLModel is built on. Migration files also remove the
trade-offs ADR-0002 accepted: there is now a record of how the schema got here,
and a change can move data as well as alter tables.

Applying them stays manual for ADR-0002's reason: a destructive operation that
runs on merge is one nobody watches.

## Considered options

- **Apply migrations in the Deploy job.** A migration that failed there would
  leave `main` holding code that can't ship, with every later merge stuck behind
  the fix. Revisit if schema changes become frequent, or someone else starts
  merging.
- **A GitHub Actions workflow with a rehearsal and an approval step.** Safer than
  running it from a laptop, but more to build and keep working than one owner and
  a few schema changes need.

## Consequences

- The first migration is a baseline that recreates the schema `push` had built.
  Production already has those tables, so it is marked as up to date with
  `alembic stamp head` rather than migrated.
- After that stamp, never run `drizzle-kit push` against production: it would
  offer to drop Alembic's own table, which isn't in the Drizzle schema.
- Alembic's autogenerate only drafts a migration. It doesn't detect a changed
  `CHECK` constraint, so read the file before applying it.
- A merge can still deploy code that expects a schema the database doesn't have.
  Nothing checks for it at startup, so the order in
  [schema-changes.md](../schema-changes.md#migrate-or-merge-first) still matters.
