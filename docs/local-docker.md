# Local Docker development

For anyone running or working on the stack locally: the first run, everyday
commands, Clerk development keys, and signing in to the
[Workspace](../GLOSSARY.md#the-private-area). PostgreSQL and the Vite frontend
run in containers, so no Node, pnpm, or PostgreSQL install is needed on the
host. The API runs on the host.

## Prerequisites

- Docker with Compose v2, on Linux. The `web` service uses the host's network,
  which Docker Desktop on other systems has to have turned on.
- [uv](https://docs.astral.sh/uv/), which installs Python, the API's packages
  and the tools that check it.

## First run

```
cp .env.example .env
docker compose run --rm deps        # installs dependencies (a few minutes)
docker compose up -d db
docker compose run --rm migrate     # creates the tables
docker compose up -d web            # the frontend

uv sync                             # installs the Python packages and tools
uv run prek install                 # checks each commit (code-checks.md)
cd backend
uv run python -m scripts.seed       # adds sample content
uv run fastapi dev app/main.py      # the API, until you press Ctrl+C
```

Then open <http://localhost:5173>. The API is also reachable directly, with its
generated docs, on <http://localhost:8000/api/docs>, and PostgreSQL on port 5432.

`seed.py` adds illustrative tutors, resources and Services, and only those that
are missing. So running it again doesn't duplicate them or overwrite anything
you have changed.

If `deps` fails because it wants to purge `node_modules`, the existing install
recorded a different store path. Remove the installed packages, then run
`deps` again:

```
rm -rf frontend/node_modules
docker compose run --rm deps
```

## Everyday use

```
docker compose up -d db web               # start the database and the frontend
docker compose logs -f web                # follow the frontend's logs
docker compose down                       # stop, keeping the database
docker compose down -v                    # stop and discard the database
docker compose run --rm verify-frontend   # the frontend's checks
```

and, from `backend/`, `uv run fastapi dev app/main.py` for the API. The Python
checks are in [code-checks.md](code-checks.md).

Both reload when you save a file: the repository is bind-mounted into the `web`
container, and the API reads it directly.

After changing the API, run `scripts/generate-client.sh`
([api-contract.md](api-contract.md#change-an-endpoint)). After changing the
tables, write a migration and apply it with `docker compose run --rm migrate`
([schema-changes.md](schema-changes.md#write-a-migration)).

### A database from before Alembic

If `migrate` stops because a type or table already exists, the database was
built by Drizzle, which this project used before. Start again with an empty one;
this deletes everything in it:

```
docker compose down -v --remove-orphans
```

Then repeat the [first run](#first-run) from `docker compose up -d db`.

### Where the database lives

PostgreSQL keeps its files in `pgdata`, a named Docker volume: storage that
Docker manages apart from any container (Compose names it
`welltutored_pgdata`; `docker volume ls` lists it). `docker compose down`
removes the containers but not the volume, so the next `up` mounts the same
data, including anything you added through the app. `down -v` removes the
volume too, so run `migrate` and `seed.py` again afterwards.

The development database is kept so that work done in the app survives a
restart. It holds sample content, not Deployment data, so it can't show whether a
schema change holds against real rows
([schema-changes.md](schema-changes.md#rehearse-a-migration-on-a-neon-branch)). The
database the tests use is separate, and starts empty
([code-checks.md](code-checks.md#api-server)).

## How requests are routed

The [Deployment](../GLOSSARY.md#delivery) serves the frontend and the API from
one origin, so the frontend calls `/api` with relative paths. Locally the two
run on separate ports, so the Vite dev server proxies `/api` to the API. The
target is `http://127.0.0.1:8000`, unless `API_PROXY_TARGET` names another. The
`web` container shares the host's network, so that address is the API running on
the host. Both listen on `127.0.0.1` only, so other computers can't reach them.

The proxy deliberately doesn't rewrite the `Origin` header: the API only
trusts the frontend's own origin, which is the local default of
`TRUSTED_ORIGINS`.

## The local dev image and the local prod image

Both run the site locally against the `db` container. They differ in the image
the site runs from:

| | Local dev image | Local prod image |
| --- | --- | --- |
| Start it | `docker compose up web`, with the API on the host (the local stack) | `docker compose up --build prod` |
| Built from | The `dev` stage of `Dockerfile`: only Node and pnpm. Your checkout is mounted in | The `runtime` stage, the one CI and Fly build, with the built app copied in |
| Serves | Vite on <http://localhost:5173>, forwarding `/api` to the API on port 8000 | One container serving the frontend and the API from one origin, on <http://localhost:8081> |
| For | Day-to-day work | Checking the production build without deploying |

Some faults show only on the local prod image, because only it builds and
serves the app the way the Deployment does: a frontend that isn't served, a
`TRUSTED_ORIGINS` that rejects the enquiry form, and the Clerk handshake
redirect in [ADR-0001](adr/0001-single-origin-deployment.md#consequences).

Sign-in works on the local dev image with the `pk_test_` and `sk_test_` keys
in `.env` ([Clerk](#clerk)). On the local prod image it doesn't by default. The
publishable key is baked into the frontend bundle at build time, and the `prod`
service passes `VITE_CLERK_PUBLISHABLE_KEY: ""` as a build argument; `.env` is
read only at runtime, too late. To sign in there, set that build argument in
`compose.yml` to a `pk_test_` key and rebuild with
`docker compose up --build prod`.

## Clerk

`CLERK_SECRET_KEY` is required even for the public site: without it the API
doesn't start.
The placeholder in `.env.example` is enough to browse the public experience;
signing in to `/workspace` needs real Clerk keys.

They must be **development** keys (`pk_test_` / `sk_test_`), not production
keys: a `pk_live_` key is discarded in favour of one for `clerk.localhost`,
which doesn't resolve ([first-deploy.md](first-deploy.md#clerk-keys) explains
`publishableKeyFromHost`, which decides this). Clerk development instances
accept any host, so localhost needs no domain configuration.

Get a set of keys in one of these ways:

- `npx clerk@latest init --accountless` creates an unclaimed development
  application and writes its keys, with no Clerk account or login. Run it in a
  scratch directory and copy the keys over: it is framework-aware and will
  otherwise try to scaffold Clerk into this repository, which already has it
  wired up. The application isn't in your Clerk dashboard, so its users are
  only the ones who sign up at `localhost`, and it isn't the instance CI uses
  (see [Which Clerk instance is which](#which-clerk-instance-is-which)).
- `npx clerk@latest env pull` writes the keys of an application you already
  own, after logging in.
- Copy them from <https://dashboard.clerk.com/~/api-keys>.

Put both in `.env`:

```
CLERK_SECRET_KEY=sk_test_...
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

Then restart the API, and recreate the `web` container, since a plain restart
keeps its old environment:

```
docker compose up -d --force-recreate web
```

### Which Clerk instance is which

Three Clerk instances can be in play, and each has its own users:

| Instance | Where its keys live | Who it signs in |
| --- | --- | --- |
| An accountless development application, if `.env` came from `--accountless` | `.env` | Whoever signed up at `localhost`. Not visible in the dashboard. |
| The development instance of the application you own | GitHub secrets `CLERK_TEST_*` ([pipeline.md](pipeline.md#credentials)) | The [Workspace Smoke](../GLOSSARY.md#delivery)'s `+clerk_test` user, created in the dashboard |
| The production instance of the same application | `fly.toml` and Fly secrets ([first-deploy.md](first-deploy.md#deploy-to-flyio)) | [Tutors](../GLOSSARY.md#the-public-site) on `welltutored.co.uk` |

A user exists only in the instance it was created in. "Couldn't find your
account" for an address you know you created usually means the keys name a
different instance. The publishable key says which one: the part after
`pk_test_` is base64 for the instance's Frontend API host, such as
`example-name-12.clerk.accounts.dev`.

## Sign in to the Workspace

A Clerk application starts with no users, and the sign-in form answers an
unknown address with "Couldn't find your account", which reads like a
configuration fault but isn't one. So sign up first.

Authenticating isn't the same as having access to the Workspace. On first
sign-in the API creates a `workspace_accounts` row with the role `pending`,
which the Workspace refuses. A database created by Compose contains no Owner to
approve it, so the first account has to be promoted directly.

1. Go to <http://localhost:5173/sign-up> and register. Development instances
   accept `+clerk_test` subaddresses and never send mail to them: register
   `you+clerk_test@example.com` and enter the fixed verification code
   `424242`. A real address works too, and Clerk emails a genuine code.
2. Promote the account to Owner:

   ```
   docker compose exec -T db psql -U postgres -d welltutored -c "
   UPDATE workspace_accounts
      SET role = 'owner', updated_at = NOW()
    WHERE lower(email) = lower('you+clerk_test@example.com')
      AND role = 'pending'
      AND NOT EXISTS (SELECT 1 FROM workspace_accounts WHERE role = 'owner')
   RETURNING id, email, role;"
   ```

   The guards make this safe to repeat: after an Owner exists it changes nothing.
   No rows returned means the address matched no pending account. Every later
   account is approved by the Owner in the Workspace instead. The
   production procedure, and the rules any automation of it must keep, are in
   [first-deploy.md](first-deploy.md#promote-the-first-owner).

### What survives what

Restarts and `docker compose down` keep both the Clerk user and the database,
so access carries over untouched.

`docker compose down -v` discards the database, and every account role with it.
The Clerk user is unaffected, because it lives on Clerk's side rather than in
PostgreSQL — so sign in rather than sign up, which writes a fresh `pending`
row, then repeat the promotion in
[Sign in to the Workspace](#sign-in-to-the-workspace).

An unclaimed accountless application expires on its own and takes its users
with it. The database is untouched, and this is the case that looks worse than
it is: Workspace Accounts are keyed on the verified email address, not the
Clerk user id. A new Clerk identity presenting an email that already has an
account resolves to that account and creates no duplicate, which
`backend/tests/crud/test_workspace_accounts.py` asserts. So
recovery isn't a fresh start:

1. Create a replacement application, as described in [Clerk](#clerk).
2. Put its two keys in `.env`.
3. Restart the API, and recreate the frontend's container:
   `docker compose up -d --force-recreate web`.
4. Sign up with the same email address as before.

The existing account is picked up again, owner role included. Only losing the
application and the database together calls for a new sign-up followed by the
promotion.

Claiming the application with `clerk auth login` avoids the expiry altogether,
and is worth doing once if this login is meant to last.

## Notes on the image

- Debian (glibc), not Alpine: `frontend/pnpm-workspace.yaml` excludes every
  `*-musl` native binary, so a musl base can't resolve lightningcss, Tailwind's oxide
  binary, or rolldown.
- `linux/amd64`: the same overrides keep only the `linux-x64` esbuild binary.
- The image installs the exact pnpm version in the `packageManager` field of
  `frontend/package.json`.
  Two versions of pnpm writing `pnpm-lock.yaml` produce churn, and both CI and
  the deployment build install with `--frozen-lockfile`, so a mismatch fails
  the deploy rather than resolving itself.
- Node's major version is in `engines` in `frontend/package.json`, which CI reads,
  and in a `FROM` line of `Dockerfile`. Change both together: installing
  the packages fails if they differ. Nothing checks the major of `@types/node`:
  keep it equal too, so that typecheck rejects what that version of Node doesn't
  have.
- Python's version is in `.python-version` and in a `FROM` line of the same file.
  `uv` fails if they differ. Nothing checks Ruff's `target-version` in the root
  `pyproject.toml`: keep it equal too, so that Ruff expects the right syntax.
- After any of these versions changes, rebuild the local images:
  `docker compose build web migrate`.
- The pnpm store lives at `.pnpm-store/` in the repository (gitignored). It
  has to share a filesystem with the installed packages so that hardlinking
  works, and `frontend/node_modules` is in the bind mount; a named volume would
  sit on another device and be ignored. It survives `docker compose down -v`, so
  reinstalls stay fast. Delete the directory to reclaim the space.
