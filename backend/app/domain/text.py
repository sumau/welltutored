"""Rules about text. Mirrors src/domain/text.ts."""

import re
import unicodedata
from math import ceil

WORDS_PER_MINUTE = 200


def truncate_at_word(text: str, max_length: int) -> str:
    """The text cut to max_length at most, without splitting a word if it can."""
    text = text.strip()
    if len(text) <= max_length:
        return text
    # One extra character, so a word that ends exactly at the limit is kept.
    boundary = text.rfind(" ", 0, max_length + 1)
    return text[: boundary if boundary > 0 else max_length].strip()


def word_slug(text: str) -> str:
    """The words as they go in an address, or "" when none are left."""
    # NFKD splits "ë" into "e" and its accent, which the next line drops.
    text = unicodedata.normalize("NFKD", text.lower())
    text = re.sub(r"[\u0300-\u036f]", "", text)
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:60]


def read_minutes(*texts: str) -> int:
    """How long the texts take to read, and never less than a minute."""
    words = sum(len(text.split()) for text in texts)
    return max(1, ceil(words / WORDS_PER_MINUTE))
