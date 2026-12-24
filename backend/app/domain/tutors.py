"""Rules about Tutors with no database or HTTP in them.

Mirrors src/domain/tutor-accents.ts, tutor-names.ts, tutor-slugs.ts and
teaching-points.ts, and wordSlug from text.ts.
"""

import re
import unicodedata

# In the order they are given out. Each Tutor has a different one.
APPROVED_ACCENTS = (
    "#D98F7F",
    "#D8B267",
    "#B5A1CC",
    "#83B7B0",
    "#9DBB83",
    "#8EA8CE",
    "#C98B9B",
    "#A88DBD",
    "#7FA6A0",
    "#8B9FC2",
    "#D08C76",
    "#C2A06E",
    "#B48C9E",
    "#8C8FB5",
    "#73A9A1",
    "#8FAE7E",
    "#A997C7",
    "#7899B5",
    "#C18A9A",
    "#9C9A72",
)

LEGACY_ACCENTS = {
    "#E7C5B5": "#D98F7F",
    "#E0D1B8": "#D8B267",
    "#D8CDE0": "#B5A1CC",
    "#C9D9D5": "#83B7B0",
    "#C7D5C5": "#9DBB83",
    "#E9E0D5": "#8EA8CE",
    "#D5E0D5": "#8EA8CE",
}


def normalise_accent(tint: str) -> str:
    """The approved accent that a stored tint is shown as."""
    tint = tint.upper()
    return tint if tint in APPROVED_ACCENTS else LEGACY_ACCENTS.get(tint, "#8EA8CE")


def initials(name: str) -> str:
    """AL for Ada Lovelace, AD for Ada."""
    parts = name.split()
    letters = parts[0][0] + parts[1][0] if len(parts) > 1 else name.strip()[:2]
    return letters.upper()


def slug_base(name: str) -> str:
    """The name as it goes in an address: "zoe-o-neill" for Zoë O'Neill."""
    # NFKD splits "ë" into "e" and its accent, which the next line drops.
    text = unicodedata.normalize("NFKD", name.lower())
    text = re.sub(r"[\u0300-\u036f]", "", text)
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:60] or "tutor"


def split_name(name: str, first_name: str, last_name: str) -> tuple[str, str]:
    """The first and last names, taken from the full name where either is blank."""
    first, _, last = " ".join(name.split()).partition(" ")
    return first_name or first, last_name or last


def is_complete_teaching_point(title: str, body: str) -> bool:
    """Only complete teaching points are public. A draft's can be half-written."""
    return len(title.strip()) >= 2 and len(body.strip()) >= 10
