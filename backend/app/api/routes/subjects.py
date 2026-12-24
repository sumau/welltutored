"""The subjects a Tutor or a Service can have. Mirrors src/api/routes/subjects.ts."""

from collections.abc import Sequence

from fastapi import APIRouter

from app.domain.subjects import SUBJECTS

router = APIRouter()


@router.get("/subjects")
def list_subjects() -> Sequence[str]:
    return SUBJECTS
