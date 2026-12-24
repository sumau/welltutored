"""Every route under /workspace. Mirrors src/api/routes/workspace.ts.

Routes added here all refuse changes from other sites. Each one still has to ask
for the account it needs, from api/deps.py.
"""

from fastapi import APIRouter, Depends

from app.api.request_origin import require_trusted_origin
from app.api.routes import (
    workspace_accounts,
    workspace_enquiries,
    workspace_profile,
    workspace_resources,
    workspace_services,
    workspace_session,
    workspace_tutors,
)

router = APIRouter(dependencies=[Depends(require_trusted_origin)])
router.include_router(workspace_session.router)
router.include_router(workspace_enquiries.router)
router.include_router(workspace_resources.router)
router.include_router(workspace_services.router)
router.include_router(workspace_profile.router)
router.include_router(workspace_tutors.router)
router.include_router(workspace_accounts.router)
