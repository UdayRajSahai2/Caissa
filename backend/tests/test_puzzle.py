import os
import shutil

import chess
import pytest

from app.db.cards import line_names, move_names
from app.domain.blunder import PositionEval
from app.domain.puzzle import LINE_PLIES, is_single_best
from app.engine.stockfish import StockfishEngine


def _cp(value: int) -> PositionEval:
    return PositionEval(cp_white=value, mate_white=None)


def _mate(value: int) -> PositionEval:
    return PositionEval(cp_white=None, mate_white=value)


def test_a_clear_gap_makes_one_best_move() -> None:
    assert is_single_best(_cp(200), _cp(0), white_to_move=True) is True
    assert is_single_best(_cp(-200), _cp(0), white_to_move=False) is True


def test_two_good_moves_are_not_a_puzzle() -> None:
    assert is_single_best(_cp(40), _cp(20), white_to_move=True) is False
    # Both moves win easily, so finding the first one teaches nothing.
    assert is_single_best(_cp(900), _cp(700), white_to_move=True) is False
    assert is_single_best(_mate(2), _mate(4), white_to_move=True) is False


def test_the_only_mate_or_the_only_legal_move_counts() -> None:
    assert is_single_best(_mate(1), _cp(100), white_to_move=True) is True
    assert is_single_best(_mate(-1), _cp(-100), white_to_move=False) is True
    assert is_single_best(_cp(0), None, white_to_move=True) is True


def test_a_line_is_named_move_by_move_and_stops_where_it_breaks() -> None:
    assert line_names(chess.STARTING_FEN, "e2e4 e7e5 g1f3") == (("e2e4", "e4"), ("e7e5", "e5"), ("g1f3", "Nf3"))
    assert line_names(chess.STARTING_FEN, "e2e4 e2e4") == (("e2e4", "e4"),)
    assert line_names(chess.STARTING_FEN, "") == ()
    assert line_names("not a board", "e2e4") == ()


_STOCKFISH = os.environ.get("STOCKFISH_PATH") or shutil.which("stockfish")


@pytest.mark.skipif(not _STOCKFISH, reason="Stockfish is not installed")
def test_stockfish_checks_a_real_position() -> None:
    engine = StockfishEngine(_STOCKFISH or "", depth=10)
    try:
        # White mates at once with Qxf7. Nothing else comes close.
        mate = chess.Board("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4")
        found = engine.check_puzzle(mate, "h5f7")
        assert found.single_best is True
        assert found.line == ("h5f7",)
        # The start position has many good moves.
        opening = engine.check_puzzle(chess.Board(), "e2e4")
        assert opening.single_best is False
        assert 1 <= len(opening.line) <= LINE_PLIES
    finally:
        engine.close()


def test_a_stored_move_that_does_not_fit_the_board_has_no_name() -> None:
    assert move_names(chess.STARTING_FEN, "e2e4", "e4e5", "a1a5") == ("", "")
