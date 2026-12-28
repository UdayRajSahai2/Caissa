"""store each game's opening, and the engine line and single-best check for each blunder

Revision ID: 0010_openings_puzzle_checks
Revises: 0009_activity
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op
from app.domain.opening import opening_family

revision: str = "0010_openings_puzzle_checks"
down_revision: str | None = "0009_activity"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_BATCH = 500


def upgrade() -> None:
    op.add_column("games", sa.Column("opening", sa.String(length=80), nullable=False, server_default=""))
    # NULL means "not checked yet": the worker fills these in without scoring the game again.
    op.add_column("blunders", sa.Column("best_line", sa.String(length=48), nullable=True))
    op.add_column("blunders", sa.Column("single_best", sa.Boolean(), nullable=True))
    _name_stored_openings()


def downgrade() -> None:
    op.drop_column("blunders", "single_best")
    op.drop_column("blunders", "best_line")
    op.drop_column("games", "opening")


def _name_stored_openings() -> None:
    games = sa.table("games", sa.column("id", sa.Integer), sa.column("pgn", sa.Text), sa.column("opening", sa.String))
    bind = op.get_bind()
    last_id = 0
    while True:
        rows = bind.execute(
            sa.select(games.c.id, games.c.pgn).where(games.c.id > last_id).order_by(games.c.id).limit(_BATCH)
        ).all()
        if not rows:
            return
        for game_id, pgn in rows:
            opening = opening_family(pgn)
            if opening:
                bind.execute(sa.update(games).where(games.c.id == game_id).values(opening=opening))
        last_id = rows[-1][0]
