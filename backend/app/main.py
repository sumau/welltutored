"""The FastAPI app. Mirrors src/app.ts."""

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.api.invalid_request import invalid_request_message
from app.api.routes import enquiries, health, resources, services, subjects, tutors, workspace

app = FastAPI(title="Well Tutored", docs_url="/api/docs", openapi_url="/api/openapi.json")


@app.exception_handler(HTTPException)
def error_body(_request: Request, error: HTTPException) -> JSONResponse:
    """Errors are `{"error": ...}`, as the frontend expects, not FastAPI's `{"detail": ...}`."""
    return JSONResponse({"error": error.detail}, status_code=error.status_code)


@app.exception_handler(RequestValidationError)
def invalid_request(request: Request, _error: RequestValidationError) -> JSONResponse:
    """400 with the route's own message, not FastAPI's 422 with a list of problems."""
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
