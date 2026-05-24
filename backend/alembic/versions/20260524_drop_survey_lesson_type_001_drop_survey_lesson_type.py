"""drop_survey_lesson_type

Revision ID: drop_survey_lesson_type_001
Revises: courses_created_by_id_001
Create Date: 2026-05-24

Wave 1 of the L30 course-authoring friction strip plan. The ``survey``
lesson type was speculative scaffolding -- zero prod rows ever used it
(verified 2026-05-24). Remove the enum value so the editor surface
shrinks and the schema accurately reflects what is shipped.

PG enum-value removal requires a rename-recreate dance (there is no
``ALTER TYPE ... DROP VALUE``). SQLite uses TEXT for enums; the upgrade
is a no-op there. The pre-check guards against the rare case where a
``survey`` row sneaks in between spec-time verification and deploy --
that row blocks the migration rather than silently breaking.

See ``feedback_l30_alembic_enum_bulk_insert_pg_vs_sqlite`` for prior
art on PG-vs-SQLite enum DDL gotchas.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "drop_survey_lesson_type_001"
down_revision: Union[str, None] = "courses_created_by_id_001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


LESSON_TYPE_VALUES_WITHOUT_SURVEY = ("article", "video", "quiz", "sandbox", "lab")
LESSON_TYPE_VALUES_WITH_SURVEY = LESSON_TYPE_VALUES_WITHOUT_SURVEY + ("survey",)


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return  # SQLite: TEXT-backed enum, nothing to do.

    # Loud assertion: any rows still on 'survey' must block this migration.
    rows = bind.execute(
        sa.text("SELECT COUNT(*) FROM lessons WHERE lesson_type = 'survey'")
    ).scalar()
    if rows:
        raise RuntimeError(
            f"Refusing to drop 'survey' enum value: {rows} lesson(s) still use it. "
            "Migrate those rows to another type before re-running."
        )

    op.execute("ALTER TYPE lessontype RENAME TO lessontype_old")
    new_type = sa.Enum(*LESSON_TYPE_VALUES_WITHOUT_SURVEY, name="lessontype")
    new_type.create(bind, checkfirst=False)
    op.execute(
        "ALTER TABLE lessons ALTER COLUMN lesson_type TYPE lessontype "
        "USING lesson_type::text::lessontype"
    )
    op.execute("DROP TYPE lessontype_old")


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return
    op.execute("ALTER TYPE lessontype RENAME TO lessontype_old")
    old_type = sa.Enum(*LESSON_TYPE_VALUES_WITH_SURVEY, name="lessontype")
    old_type.create(bind, checkfirst=False)
    op.execute(
        "ALTER TABLE lessons ALTER COLUMN lesson_type TYPE lessontype "
        "USING lesson_type::text::lessontype"
    )
    op.execute("DROP TYPE lessontype_old")
