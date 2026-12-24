"""The only list of subjects. Mirrors src/domain/subjects.ts.

They are stored as text, so adding one here needs no migration.
"""

from collections.abc import Sequence

# Alphabetical, because they are shown in this order.
SUBJECTS = (
    "Arabic",
    "Art",
    "Biology",
    "Business",
    "Chemistry",
    "Classical Arabic",
    "Computer Science",
    "Economics",
    "English",
    "French",
    "Further Maths",
    "Geography",
    "History",
    "Law",
    "Maths",
    "Physics",
    "Politics",
    "Psychology",
    "Religious Studies",
    "Science",
    "Sociology",
    "Spanish",
)

MAX_TUTOR_SUBJECTS = 3


def tutor_subjects_problem(subjects: Sequence[str]) -> str | None:
    """What's wrong with a Tutor's subjects, or None. Having none is fine in a draft."""
    if not all(subject in SUBJECTS for subject in subjects):
        return "Choose subjects from the list."
    if len(set(subjects)) != len(subjects):
        return "Choose each subject once."
    if len(subjects) > MAX_TUTOR_SUBJECTS:
        return f"Choose up to {MAX_TUTOR_SUBJECTS} subjects."
    return None
