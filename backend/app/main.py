"""The FastAPI app. Mirrors src/app.ts, for the trial's one route only."""

from fastapi import APIRouter, FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.api.routes import workspace_services

app = FastAPI(title="Well Tutored", docs_url="/api/docs", openapi_url="/api/openapi.json")


@app.exception_handler(HTTPException)
def error_body(_request: Request, error: HTTPException) -> JSONResponse:
    """Errors are `{"error": ...}`, as the frontend expects, not FastAPI's `{"detail": ...}`."""
    return JSONResponse({"error": error.detail}, status_code=error.status_code)


api = APIRouter(prefix="/api")
api.include_router(workspace_services.router)
app.include_router(api)
