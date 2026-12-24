import pytest

from app.domain.tutors import initials, normalise_accent, slug_base


@pytest.mark.parametrize(
    ("name", "slug"),
    [("Ada Lovelace", "ada-lovelace"), ("  Zoë O'Neill ", "zoe-o-neill"), ("李", "tutor")],
)
def test_a_slug_has_only_plain_letters_and_dashes(name: str, slug: str) -> None:
    assert slug_base(name) == slug


def test_initials_are_two_letters() -> None:
    assert initials("Ada King Lovelace") == "AK"
    assert initials("ada") == "AD"


def test_an_accent_that_is_no_longer_approved_becomes_one_that_is() -> None:
    assert normalise_accent("#d98f7f") == "#D98F7F"
    assert normalise_accent("#E7C5B5") == "#D98F7F"
    assert normalise_accent("#123456") == "#8EA8CE"
