# Every image the project builds. Each is a stage here, so they share one Node and
# pnpm, and one Python and uv:
#
#   node-base     Node and pnpm
#   ├─ dev        the frontend's local containers (docker-compose.yml)
#   └─ frontend   builds the site
#   python-base   Python and uv
#   ├─ migrate    applies migrations to the local database (docker-compose.yml)
#   └─ runtime    the production image, with the site that `frontend` built
#
# `runtime` has to stay last: Fly and CI name no stage, so they build the last one.
# See docs/pipeline.md for how it is checked and deployed.
#
# Build from the repository root, not from docker/:
#   docker build -f docker/Dockerfile --build-arg VITE_CLERK_PUBLISHABLE_KEY=pk_... -t welltutored .

# glibc (bookworm), not Alpine, and linux/amd64: frontend/pnpm-workspace.yaml prunes
# every musl and non-x64 native binary (esbuild, lightningcss, @tailwindcss/oxide,
# rolldown) out of the lockfile, so no other base can resolve a frozen install.
# The CI runner has the same constraint.
#
# A FROM line can't read a version from a file. `pnpm install` fails if this Node
# isn't the one "engines" in frontend/package.json asks for.
FROM --platform=linux/amd64 node:26-bookworm-slim AS node-base

# The version that "packageManager" in frontend/package.json names, as in CI.
RUN --mount=type=bind,source=frontend/package.json,target=/tmp/package.json \
    npm install -g "$(node -p 'require("/tmp/package.json").packageManager')" \
    && npm cache clean --force


# Holds no code: docker-compose.yml mounts the checkout at /app.
FROM node-base AS dev

ENV PNPM_HOME=/home/node/.local/share/pnpm
ENV PATH=$PNPM_HOME:$PATH

# Pre-create the store path so the named volume mounted there inherits
# node's ownership instead of root's.
RUN mkdir -p $PNPM_HOME/store && chown -R node:node /home/node/.local

WORKDIR /app
USER node


FROM node-base AS frontend

# Clerk's publishable key is read by the browser bundle, so it is baked in here
# rather than supplied at runtime. It is a public value; the secret key is not
# needed to build. Without it the private /workspace area cannot sign in, while
# the public site still works.
ARG VITE_CLERK_PUBLISHABLE_KEY=""
ENV VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY

WORKDIR /app

# NODE_ENV is deliberately left alone in this stage: setting it to production
# here would make pnpm skip the devDependencies that vite and esbuild live in.
COPY . .
WORKDIR /app/frontend
RUN pnpm install --frozen-lockfile

# It doesn't typecheck: that is CI's job (.github/workflows/ci.yml).
RUN pnpm run build


FROM --platform=linux/amd64 python:3.14-slim-bookworm AS python-base

COPY --from=ghcr.io/astral-sh/uv:0.11.6 /uv /usr/local/bin/uv

# uv has to use this image's Python. If .python-version asks for another, it fails
# instead of downloading that one.
ENV UV_PYTHON_DOWNLOADS=never

WORKDIR /app
COPY .python-version ./


# Holds no code: docker-compose.yml mounts the migrations and the lockfile.
FROM python-base AS migrate

# Outside /app, where the project's own .venv would go.
ENV UV_PROJECT_ENVIRONMENT=/tmp/venv
# The cache is a volume, on another filesystem, so uv can't hardlink from it.
ENV UV_LINK_MODE=copy

WORKDIR /app/backend
CMD ["uv", "run", "--locked", "--no-dev", "alembic", "upgrade", "head"]


FROM python-base AS runtime

# The packages before the code, so a code change reuses this layer. Compiling them
# to bytecode now makes the server start faster.
# --no-dev leaves out the repository's tools, which the root pyproject.toml lists.
COPY pyproject.toml uv.lock ./
COPY backend/pyproject.toml ./backend/
RUN uv sync --locked --package welltutored-backend --no-dev --no-cache --compile-bytecode

COPY backend/app ./app
COPY --from=frontend /app/frontend/dist/public ./web

ENV PATH=/app/.venv/bin:$PATH
ENV PORT=8080
ENV WEB_CLIENT_ROOT=/app/web
# Blank, so that the local defaults in app/core/config.py can't apply here. Without
# a DATABASE_URL the server refuses to start, and without TRUSTED_ORIGINS it
# refuses every enquiry.
ENV DATABASE_URL=""
ENV TRUSTED_ORIGINS=""
# Only Fly's proxy can reach the server, so believe it when it says a visitor
# used https.
ENV FORWARDED_ALLOW_IPS="*"

# Any user but root. The files stay root's, so the server can't change its own code.
USER nobody
EXPOSE 8080

# It listens on PORT. /api/healthz is the check to point a platform's health probe at.
CMD ["fastapi", "run", "app/main.py"]
