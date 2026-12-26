# Schema changes

For whoever changes the database schema: writing the migration, whether to
apply it before or after the merge, applying it to the
[Deployment](../GLOSSARY.md#delivery), and rehearsing it on a Neon branch. Every
other doc links here for the order of migration and merge.

If what the browser sends or receives changes too, also
[update the API contract](api-contract.md#change-an-endpoint).

A **migration** is a Python file that changes the tables from one version of the
schema to the next. They are in `backend/migrations/versions`, and
[Alembic](https://alembic.sqlalchemy.org/) applies them in order. It records the
last one it applied in the database itself, in a table called
`alembic_version`, so it knows which are still to come.

The commands on this page run on the host, from `backend/`, with
[uv](https://docs.astral.sh/uv/).

## Write a migration

1. Change the classes in `backend/app/models.py`.
2. Bring the development database up to date with the migrations already there:
   `docker compose run --rm migrate`.
3. Have Alembic draft the new one, by comparing the classes with that database:

   ```sh
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/welltutored \
     uv run alembic revision --autogenerate -m "what changed"
   ```

   The file is numbered after the last one. If another branch merges a migration
   with the same number first, undo yours locally with `alembic downgrade -1`
   **before** merging `main` in, then delete it and draft it again. Otherwise your
   database takes the other one as already applied.
4. Read the draft, and fix it where it is wrong (see below). Fill in
   `downgrade` too: it is how the change is undone.
5. Run `docker compose run --rm migrate` again to apply it locally, then the
   [Python checks](code-checks.md#api-server).

The draft is only a start. Alembic compares two states, so it can't tell what
you meant, and **it never warns about losing data**:

- **A rename looks like a drop and an add**, which loses what the column held.
  Replace the pair with `op.alter_column` and its `new_column_name`, or
  `op.rename_table`.
- **It misses a changed `CHECK` constraint, and a changed list of choices in an
  enum.** Write those by hand.
- **A new column that can't be empty needs a value for the rows already there.**
  Give it a `server_default`.
- **Moving data is up to you.** `op.execute` runs any SQL, so a migration can
  copy values to a new column before dropping the old one.

`backend/tests/test_migrations.py` applies every migration to an empty database
and compares the result with the classes, constraints and enums included. So it
catches a change with no migration, but not one that loses data.

## Migrate or merge first

- **Adding or changing schema:** migrate production **before** merging. A merge
  to `main` deploys code that expects the new schema, and nothing checks that it
  is there.
- **Removing a column or table:** merge **first**, then migrate. The merged code
  must no longer read what the migration removes, so the live code never reads
  something already dropped. Migrate after the deploy finishes, and
  [rehearse it](#rehearse-a-migration-on-a-neon-branch) first.

Prefer an additive change, such as a new nullable column or table: only then
can a deploy be rolled back past the migration
([pipeline.md](pipeline.md#roll-back-a-deploy) has why).

## Migrate the Deployment

Nothing applies migrations for you, and the [Deploy](../GLOSSARY.md#delivery)
job deliberately doesn't: [ADR-0005](adr/0005-alembic-migrations-by-hand.md) is
why. Run them from a checkout of the branch that has the migration.

1. Read the **direct** connection string into a shell variable. `read -rs` takes
   it without echoing it or writing it to shell history; paste it,
   `?sslmode=require` included, and press Enter:

   ```sh
   read -rsp 'Direct DATABASE_URL: ' DIRECT_DATABASE_URL; echo
   ```

2. See which migration the database is on:

   ```sh
   DATABASE_URL="$DIRECT_DATABASE_URL" uv run alembic current
   ```

   Every command prints the database it reached, as `Database: host/name`.
   **Check that it is Neon's host, without `-pooler`,** before going on.
3. Apply the rest:

   ```sh
   DATABASE_URL="$DIRECT_DATABASE_URL" uv run alembic upgrade head
   ```

4. Confirm that the database now matches the code:

   ```sh
   DATABASE_URL="$DIRECT_DATABASE_URL" uv run alembic check
   ```

   It prints `No new upgrade operations detected.`

Use Neon's direct connection string here, not the pooled one, which is the
application's: pooled connections are a poor fit for changing tables. Why it
needs `?sslmode=require` is in [first-deploy.md](first-deploy.md#create-the-database).

Alembic takes the database only from `DATABASE_URL`, and stops if that is
empty. It has no local default, so it can't quietly change the wrong database.

A migration that fails partway changes nothing: they all run in one transaction.
Fix the file, and run the command again.

## Rehearse a migration on a Neon branch

A migration you are unsure of, such as a rename, a dropped column or a new
constraint on a table that already has rows, can be run against a copy of the
Deployment database first. The local development database has sample content, not
the Deployment's rows, so it can't tell you whether a constraint holds against
real data. A Neon branch can: it is a copy-on-write clone of the database at the
moment you create it, made in seconds, with its own connection strings.

1. **Create the branch.** In the Neon dashboard, open the project, go to
   **Branches**, and create one from the branch the Deployment's
   `DATABASE_URL` points at. Name it for what it is, such as
   `migration-rehearsal`.
2. **Take its direct connection string**, not the pooled one, and append
   `?sslmode=require`.
3. **Migrate it** as you would the Deployment, but with a variable of its own, so
   that the two can't be confused:

   ```sh
   read -rsp 'Rehearsal branch DATABASE_URL: ' REHEARSAL_DATABASE_URL; echo
   DATABASE_URL="$REHEARSAL_DATABASE_URL" uv run alembic upgrade head
   ```

   The host it prints should be the branch's, which differs from the
   Deployment's.
4. **Query the tables the change touches**, to confirm that the rows came
   through as you expected.
5. **Delete the branch** from the same **Branches** page. It shares storage
   with its parent until either one diverges, so leaving it costs little at
   first, but it counts towards the project's branch limit and goes stale.

The branch is a disposable copy. Nothing you do to it reaches the Deployment,
so a migration that goes wrong there is the result you were looking for: fix
it, delete the branch, and branch again.
