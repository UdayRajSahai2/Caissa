import math
from dataclasses import dataclass

from app.domain.blunder import PositionEval

# How far the best move must stand above the second, in win-chance points (PUZ-02).
SINGLE_BEST_GAP = 10.0
# Half-moves of the engine's line that are stored (PUZ-05).
LINE_PLIES = 5


@dataclass(frozen=True)
class PuzzleCheck:
    """PUZ-02 and PUZ-05: is there one clearly best move, and how does the game go on after it."""

    line: tuple[str, ...]
    single_best: bool


def is_single_best(best: PositionEval, second: PositionEval | None, white_to_move: bool) -> bool:
    """Win chance, not centipawns: +9 against +7 is a large gap, but both moves simply win."""
    if second is None:
        return True
    return _win_chance(best, white_to_move) - _win_chance(second, white_to_move) >= SINGLE_BEST_GAP


def _win_chance(evaluation: PositionEval, for_white: bool) -> float:
    """The REV-02 formula, 0 to 100, for the side to move."""
    if evaluation.mate_white is not None:
        white = 100.0 if evaluation.mate_white > 0 else 0.0
    else:
        white = 100 / (1 + math.exp(-0.00368208 * (evaluation.cp_white or 0)))
    return white if for_white else 100 - white
