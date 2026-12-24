"""Every route under /workspace. Mirrors src/api/routes/workspace.ts.

Routes added here all refuse changes from other sites. Each one still has to ask
for the account it needs, from api/deps.py.
"""

from fastapi import APIRouter, Depends

from app.api.request_origin import require_trusted_origin
from app.api.routes import workspace_services

router = APIRouter(dependencies=[Depends(require_trusted_origin)])
router.include_router(workspace_services.router)
