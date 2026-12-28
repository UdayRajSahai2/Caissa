import re

_ECO_URL = re.compile(r'^\[ECOUrl "https?://www\.chess\.com/openings/([^"?#]+)"\]', re.MULTILINE)
_MAX_LENGTH = 80
_FAMILY_ENDS = frozenset({"Defense", "Opening", "Game", "Gambit", "Attack", "System"})
_QUEENS_GAMBIT_KINDS = frozenset({"Accepted", "Declined"})
# Chess.com slugs drop apostrophes and hyphens.
_SPELLING = {
    "Alekhines": "Alekhine's",
    "Birds": "Bird's",
    "Bishops": "Bishop's",
    "Kings": "King's",
    "Petrovs": "Petrov's",
    "Philidors": "Philidor's",
    "Queens": "Queen's",
}
_HYPHENATED = {"Caro Kann": "Caro-Kann", "Nimzo Indian": "Nimzo-Indian"}


def opening_family(pgn: str) -> str:
    """WRP-01. "Sicilian Defense" from the ECOUrl header Chess.com writes, or "" when there is none.

    Variations are dropped: a report needs several games per opening, and a full name is
    often unique to one game.
    """
    match = _ECO_URL.search(pgn)
    if match is None:
        return ""
    words: list[str] = []
    for word in match.group(1).split("/")[0].split("-"):
        # The slug ends with moves, such as "2...d6" or "3.Nf3".
        if not word.isalpha():
            break
        words.append(word)
    if not words or words == ["Undefined"]:
        return ""
    end = next((index for index, word in enumerate(words) if word in _FAMILY_ENDS), len(words) - 1)
    if words[end] == "Gambit" and words[end + 1 : end + 2] and words[end + 1] in _QUEENS_GAMBIT_KINDS:
        end += 1
    name = " ".join(_SPELLING.get(word, word) for word in words[: end + 1])
    for plain, hyphenated in _HYPHENATED.items():
        name = name.replace(plain, hyphenated)
    return name[:_MAX_LENGTH]
