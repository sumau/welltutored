"""How long browsers may keep a public answer."""

from fastapi import Depends, Response


def set_public_cache_headers(response: Response) -> None:
    """Browsers may reuse a public page for 30 seconds, then show it for another 60
    while fetching a new one. FastAPI adds this to a success but not to an error."""
    response.headers["Cache-Control"] = "public, max-age=30, stale-while-revalidate=60"


PublicCache = Depends(set_public_cache_headers)
