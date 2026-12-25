"""Serves the built frontend, so the site and the API share one address
(docs/adr/0001-single-origin-deployment.md). Mirrors src/core/web-client.ts.

FastAPI's own `app.frontend()` isn't used: it answers 404 to a request that doesn't ask
for HTML by name, as the bots that preview a shared link often don't, and it sets no
cache headers.
"""

from pathlib import Path

from fastapi import FastAPI
from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

INDEX = "index.html"


class WebClient(StaticFiles):
    """A file from the build, or index.html for any other address, because the
    frontend's own router decides which page that is."""

    async def get_response(self, path: str, scope: Scope) -> Response:
        top_folder = path.split("/")[0]
        # An unknown API address, which must not look like a page that worked.
        if top_folder == "api":
            raise HTTPException(404)
        try:
            response = await super().get_response(path, scope)
        except HTTPException as error:
            # A missing asset stays a 404: a browser can't run a page as a script.
            if error.status_code != 404 or top_folder == "assets":
                raise
            response = await super().get_response(INDEX, scope)

        # Vite puts a hash of the contents in each asset's name, so an asset never
        # changes. index.html names the current assets, so browsers must check it's new.
        response.headers["Cache-Control"] = (
            "public, max-age=31536000, immutable" if top_folder == "assets" else "no-cache"
        )
        return response


def serve_web_client(app: FastAPI, root: str) -> None:
    if not (Path(root) / INDEX).is_file():
        raise RuntimeError(f'WEB_CLIENT_ROOT "{root}" has no {INDEX}. Build the frontend first.')
    # What the router does when no route matches, so a page can never hide a route.
    app.router.default = WebClient(directory=root)
