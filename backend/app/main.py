"""The FastAPI app. Mirrors src/app.ts."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from pydantic.alias_generators import to_camel
from starlette.exceptions import HTTPException
from starlette.middleware import Middleware
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.invalid_request import invalid_request_message
from app.api.middleware import BodySizeLimit, TrustedOriginsOnly, json_for_unexpected_errors
from app.api.public_origin import get_public_origin, redirect_to_public_origin
from app.api.routes import enquiries, health, resources, services, subjects, tutors, workspace
from app.api.schemas import Error
from app.core.config import serves_api_docs, web_client_root
from app.core.logs import configure_logging, log_request
from app.core.web_client import serve_web_client


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    """Runs once, before the first request. An error here stops the server starting."""
    configure_logging()
    get_public_origin()
    yield


def operation_id(route: APIRoute) -> str:
    """`list_tutors` is `listTutors` in the contract, so the frontend's hook is
    `useListTutors`. Renaming a route's function renames its hook."""
    return to_camel(route.name)


app = FastAPI(
    title="Well Tutored",
    generate_unique_id_function=operation_id,
    docs_url="/api/docs",
    redoc_url=None,  # a second docs page, which nobody uses
    # Without this address, FastAPI serves no docs page either.
    openapi_url="/api/openapi.json" if serves_api_docs() else None,
    lifespan=lifespan,
    # The first is the outermost: it sees a request first and its response last.
    middleware=[
        Middleware(BaseHTTPMiddleware, dispatch=log_request),
        Middleware(BaseHTTPMiddleware, dispatch=redirect_to_public_origin),
        Middleware(TrustedOriginsOnly),
        Middleware(BaseHTTPMiddleware, dispatch=json_for_unexpected_errors),
        Middleware(BodySizeLimit),
    ],
)


@app.exception_handler(HTTPException)
def error_body(_request: Request, error: HTTPException) -> JSONResponse:
    """Errors are `{"error": ...}`, as the frontend expects, not FastAPI's `{"detail": ...}`."""
    # FastAPI's own words for an address, or a method on it, that has no route.
    if error.detail in ("Not Found", "Method Not Allowed"):
        return JSONResponse({"error": "Not found."}, status_code=404)
    return JSONResponse({"error": error.detail}, status_code=error.status_code)


@app.exception_handler(RequestValidationError)
def invalid_request(request: Request, error: RequestValidationError) -> JSONResponse:
    """400 with the route's own message, not FastAPI's 422 with a list of problems."""
    if any(problem["type"] == "json_invalid" for problem in error.errors()):
        return JSONResponse({"error": "Invalid request."}, status_code=400)
    return JSONResponse({"error": invalid_request_message(request)}, status_code=400)


# Describes `error_body` and `invalid_request` above in the contract. Without it,
# FastAPI lists its own 422 for each route, which this API never sends.
api = APIRouter(prefix="/api", responses={"default": {"model": Error, "description": "Any error"}})
api.include_router(health.router, tags=["health"])
api.include_router(tutors.router, tags=["tutors"])
api.include_router(resources.router, tags=["resources"])
api.include_router(services.router, tags=["services"])
api.include_router(subjects.router, tags=["tutors"])
api.include_router(enquiries.router, tags=["enquiries"])
api.include_router(workspace.router, tags=["workspace"])
app.include_router(api)

if root := web_client_root():
    serve_web_client(app, root)
