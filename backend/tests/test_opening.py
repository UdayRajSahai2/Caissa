import pytest

from app.domain.opening import opening_family


def _pgn(slug: str) -> str:
    return f'[Event "Live Chess"]\n[ECO "B50"]\n[ECOUrl "https://www.chess.com/openings/{slug}"]\n\n1. e4 *'


@pytest.mark.parametrize(
    ("slug", "expected"),
    [
        ("Sicilian-Defense-Open-2...d6-3.d4", "Sicilian Defense"),
        ("Sicilian-Defense-Najdorf-Variation", "Sicilian Defense"),
        ("Queens-Gambit-Declined-3.Nc3-Nf6", "Queen's Gambit Declined"),
        ("Queens-Pawn-Opening-Accelerated-London-System", "Queen's Pawn Opening"),
        ("Caro-Kann-Defense-Advance-Variation", "Caro-Kann Defense"),
        ("Ruy-Lopez-Opening-Berlin-Defense", "Ruy Lopez Opening"),
        ("Italian-Game-3...Nf6", "Italian Game"),
        ("Grob", "Grob"),
        ("Undefined", ""),
        ("3.Nf3", ""),
    ],
)
def test_variations_are_grouped_by_family(slug: str, expected: str) -> None:
    assert opening_family(_pgn(slug)) == expected


def test_a_missing_or_foreign_header_has_no_opening() -> None:
    assert opening_family("1. e4 e5 *") == ""
    assert opening_family('[ECOUrl "https://evil.example/openings/Sicilian-Defense"]\n\n1. e4 *') == ""


def test_a_very_long_name_fits_the_column() -> None:
    assert len(opening_family(_pgn("-".join(["Long"] * 60)))) <= 80
