"""add unique constraints for vote cast and attendance

Revision ID: d3e4f5g6h7i8
Revises: 569a36f34969
Create Date: 2026-04-23 11:10:00.000000+00:00

"""
from alembic import op

# revision identifiers, used by Alembic
revision = "d3e4f5g6h7i8"
down_revision = "569a36f34969"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_unique_constraint(
        "uq_vote_cast_member",
        "board_votes_cast",
        ["vote_id", "board_member_id"],
    )
    op.create_unique_constraint(
        "uq_meeting_attendance_user",
        "meeting_attendance",
        ["meeting_id", "user_id"],
    )


def downgrade() -> None:
    op.drop_constraint("uq_meeting_attendance_user", "meeting_attendance", type_="unique")
    op.drop_constraint("uq_vote_cast_member", "board_votes_cast", type_="unique")
