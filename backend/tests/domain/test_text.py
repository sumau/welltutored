from app.domain.text import read_minutes, truncate_at_word


def test_long_text_is_cut_between_words() -> None:
    assert truncate_at_word("  short  ", 10) == "short"
    assert truncate_at_word("one two three", 9) == "one two"
    assert truncate_at_word("one two three", 7) == "one two"  # ends exactly at the limit
    assert truncate_at_word("unbreakable", 4) == "unbr"


def test_reading_time_rounds_up_and_is_at_least_a_minute() -> None:
    assert read_minutes("") == 1
    assert read_minutes("word " * 200) == 1
    assert read_minutes("word " * 200, "Heading") == 2
