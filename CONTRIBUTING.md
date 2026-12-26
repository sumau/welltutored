# Contributing

How a change gets from an idea to production, for anyone changing the project.
[README.md](README.md) covers what the project is and how to run it; this file
covers how to change it.

## Merging to `main` ships to production

CI deploys to Fly on every push to `main` and then runs the Prod Smoke
against the live site. There is no separate release step, so a merged pull
request is a shipped one. The rest of this page follows from that.
[docs/pipeline.md](docs/pipeline.md) shows every check between a pull
request and the live site, and which of them block.

## Plans and issues

Issues live in `sumau/welltutored` on GitHub.

- A change that takes more than one pull request gets a tracking issue: the
  decisions, then a `- [ ]` checklist of steps, with steps only a human can do
  marked as such. Tick each box as its step lands on `main`, link the pull
  requests, and close the issue when the last box is ticked.
- Plans live in issues, not in `*-PLAN.md` files in the repo.
- Plan each change with `/grill-with-docs` from the mattpocock-skills plugin.
  It records the terms it settles in [GLOSSARY.md](GLOSSARY.md) and its
  decisions as ADRs where relevant. Its config is in
  [docs/agents/](docs/agents/).
- Design work uses `/impeccable`. Its shared settings are in
  `frontend/.impeccable/`.
- Triage uses the labels in
  [docs/agents/triage-labels.md](docs/agents/triage-labels.md).

## Claude Code skills

Skills come from the repo, never from a personal install, so everyone runs
the same ones.

- A skill used as published comes from a plugin that
  [.claude/settings.json](.claude/settings.json) enables and pins to one
  commit. To upgrade, change the commit in a pull request.
- To change a published skill, don't copy it. Pin it the same way, and write a
  small skill in `.claude/skills/` that calls it and adds only what differs.
  That works only for a skill you invoke yourself. Other skills load some
  skills by name (`/grill-with-docs` loads domain-modeling), which skips a
  wrapper. Put a change to one of those in `AGENTS.md` instead.
- When a plugin bundles skills the project doesn't want, pin only the folder of
  the one it does, as the `wondelai` entry in that settings file does.

Install the plugins once per clone: open Claude Code in the clone and trust
the folder, which adds the pinned marketplaces, then run
`claude plugin install <plugin> --scope project` for each entry in
`enabledPlugins` in that settings file. The install fails if you run it
before that first session.

## Make a change

Everything runs in containers, except the Python code, which uses uv on the host;
there is no host Node, pnpm or PostgreSQL. See
[docs/local-docker.md](docs/local-docker.md).

- Branch from an up-to-date `main`, one branch per pull request.
- Don't stack pull requests. GitHub doesn't always retarget a stacked pull
  request when its base merges, so it can land on a branch instead of `main`.
  Wait for the previous one to merge, then branch from `main` again.
- Use the terms in [GLOSSARY.md](GLOSSARY.md), and avoid the synonyms it lists.
- In `frontend/src`, a file that holds a page or component is named after it, in
  PascalCase (`TutorCard.tsx`). Other TypeScript files, and all folders, are
  kebab-case (`route-map.ts`). `components/ui` keeps shadcn's own kebab-case
  names.
- A change keeps the docs true. If it makes a statement in the docs false,
  update the statement in the same pull request.
- Don't repeat in the docs a version that a config file sets, unless the reader
  needs it to follow the instructions.
- Docs state the current rules and what they are for. History goes in issues
  and ADRs: an issue number is fine as a pointer, not as the story.
  Record a decision a reader will question as an ADR in
  [docs/adr/](docs/adr/). When a decision changes, write a new ADR and mark
  the old one `superseded by ADR-NNNN`, rather than rewriting it. A rename or
  a broken link can still be fixed in place.
- After changing the API, regenerate the contract and the code made from it, and
  commit both, as [docs/api-contract.md](docs/api-contract.md#change-an-endpoint) says.
  Never edit generated code by hand.

## Prepare a pull request

- The checks in CI's `verify` job are green
  ([docs/code-checks.md](docs/code-checks.md) lists the commands).
  For a change to Markdown files alone, the Docs Check is enough, as it is in
  CI: `uv run python -m scripts.docs_check`.
  The smokes against the production image run in CI
  ([docs/pipeline.md](docs/pipeline.md)).
- For a UI or build change, click through the running app as well
  ([docs/local-docker.md](docs/local-docker.md#everyday-use)).
- For a change to routing, public API responses, deployment configuration or
  the enquiry journey, also run the Public Site Smoke against the local stack
  ([docs/smoke-checks.md](docs/smoke-checks.md#run-against-the-local-dev-image)).
- After merging a change that touches auth, Clerk or the `@clerk/*` versions,
  sign in on `https://welltutored.co.uk` and open the
  [Workspace](GLOSSARY.md#the-private-area). The Workspace Smoke uses the Clerk
  development instance, so this is the part CI can't cover.
- **The lockfile must stay stable.** CI and the deployment build both install
  with `--frozen-lockfile`. `frontend/package.json` pins `packageManager`, and
  `docker/Dockerfile` and `docker/Dockerfile.dev` pin the matching pnpm; change
  all three together or the deploy fails on a lockfile it didn't expect.
- **Documentation is validated.** The
  [Docs Check](docs/code-checks.md#the-docs-check) is a step of CI's `verify`
  job, so a broken doc blocks the merge.

## Schema changes

Each change to the tables is a migration file, reviewed in its pull request. CI
doesn't apply it: that is done by hand
([ADR-0005](docs/adr/0005-alembic-migrations-by-hand.md)), and
[docs/schema-changes.md](docs/schema-changes.md#migrate-the-deployment) has the
commands.

- Migrate and merge in the order in
  [docs/schema-changes.md](docs/schema-changes.md#migrate-or-merge-first).
- A merged pull request doesn't mean its migration was applied. Confirm it
  before ticking its box or starting the next schema change.
- Read a migration for lost data before applying it. Alembic doesn't warn.
- Rehearse a migration that touches existing rows (a rename, a dropped column, a new
  constraint) on the local database, then on a Neon branch of the
  [Deployment](GLOSSARY.md#delivery)
  ([docs/schema-changes.md](docs/schema-changes.md#rehearse-a-migration-on-a-neon-branch)).

## Secrets in instructions

Docs and runbooks that set a secret or a connection string read it into a
named shell variable first, then reference that variable:

```sh
read -rsp 'Direct DATABASE_URL: ' DIRECT_DATABASE_URL; echo
```

Never write a placeholder literal for someone to edit in place, and never
`export` the value. Each Neon string has its own name (`DIRECT_DATABASE_URL`,
`POOLED_DATABASE_URL`, `REHEARSAL_DATABASE_URL`), never a bare `DATABASE_URL`.

## Merge a pull request

The maintainer merges, since merging deploys. A pull request merges only when
it contains the latest `main`, and nothing checks it again after the merge,
so re-run an old pull request's checks before merging it
([docs/pipeline.md](docs/pipeline.md#github-actions)). When a pull request is part of a
plan, say in it which pull requests are ready and the order to merge them in,
and leave a status comment on the tracking issue: what is ready, what comes
next, and anything learned along the way.
