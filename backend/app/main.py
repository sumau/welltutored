"""The FastAPI app. Mirrors src/app.ts."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from starlette.middleware import Middleware
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.invalid_request import invalid_request_message
from app.api.middleware import BodySizeLimit, TrustedOriginsOnly, json_for_unexpected_errors
from app.api.public_origin import get_public_origin, redirect_to_public_origin
from app.api.routes import enquiries, health, resources, services, subjects, tutors, workspace
from app.core.logs import configure_logging, log_request


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    """Runs once, before the first request. An error here stops the server starting."""
    configure_logging()
    get_public_origin()
    yield


app = FastAPI(
    title="Well Tutored",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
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


api = APIRouter(prefix="/api")
api.include_router(health.router)
api.include_router(tutors.router)
api.include_router(resources.router)
api.include_router(services.router)
api.include_router(subjects.router)
api.include_router(enquiries.router)
api.include_router(workspace.router)
app.include_router(api)
