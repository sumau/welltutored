import pytest

from app.domain.tutors import (
    initials,
    is_complete_teaching_point,
    normalise_accent,
    slug_base,
    split_name,
)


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


def test_a_blank_first_or_last_name_comes_from_the_full_name() -> None:
    assert split_name("Ada King Lovelace", "", "") == ("Ada", "King Lovelace")
    assert split_name("Ada Lovelace", "Augusta", "") == ("Augusta", "Lovelace")
    assert split_name("Ada", "", "") == ("Ada", "")


def test_a_teaching_point_is_complete_with_a_title_and_a_sentence() -> None:
    assert is_complete_teaching_point("Clarity", "We take it slowly.")
    assert not is_complete_teaching_point("Clarity", "Slowly.")
    assert not is_complete_teaching_point("  ", "We take it slowly.")
