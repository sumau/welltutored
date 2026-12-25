# Production image: one container serving the built frontend and the API on a
# single origin. See docs/pipeline.md for how it is checked and deployed.
#
# Build from the repository root, not from docker/:
#   docker build -f docker/Dockerfile --build-arg VITE_CLERK_PUBLISHABLE_KEY=pk_... -t welltutored .
#
# The frontend stage needs glibc (bookworm), not Alpine, and linux/amd64:
# pnpm-workspace.yaml prunes every musl and non-x64 native binary (esbuild,
# lightningcss, @tailwindcss/oxide, rolldown) out of the lockfile, so no other
# base can resolve a frozen install.
# Same constraint as docker/Dockerfile.dev and the CI runner.

FROM --platform=linux/amd64 node:24-bookworm-slim AS frontend

# Clerk's publishable key is read by the browser bundle, so it is baked in here
# rather than supplied at runtime. It is a public value; the secret key is not
# needed to build. Without it the private /workspace area cannot sign in, while
# the public site still works.
ARG VITE_CLERK_PUBLISHABLE_KEY=""
ENV VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY

# Pinned to the root package.json "packageManager" field, like Dockerfile.dev
# and the CI setup action. Keep all of them in step.
RUN npm install -g pnpm@10.34.5 && npm cache clean --force

WORKDIR /app

# NODE_ENV is deliberately left alone in this stage: setting it to production
# here would make pnpm skip the devDependencies that vite and esbuild live in.
COPY . .
RUN pnpm install --frozen-lockfile

# Not `pnpm run build`: docs:check and the full typecheck are CI's job
# (.github/workflows/ci.yml).
RUN pnpm --filter @welltutored/frontend run build


FROM --platform=linux/amd64 python:3.14-slim-bookworm AS runtime

COPY --from=ghcr.io/astral-sh/uv:0.11.6 /uv /usr/local/bin/uv

WORKDIR /app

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
