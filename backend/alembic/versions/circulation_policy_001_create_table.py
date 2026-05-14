# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Create circulation_policy matrix table + bookbinding enum + catalog_items.binding.

Revision ID: circulation_policy_001
Revises: teacher_role_001
Create Date: 2026-05-14

Per-format / per-audience / per-binding / per-collection circulation rules.
Sparse matrix: NULL columns mean "fall through to next level."

Seeds:
- One (role=NULL, item_type=X, binding=NULL, collection=NULL) row per ItemType,
  mirroring system_settings global defaults so behavior is unchanged at deploy.
- One (role='child', item_type=NULL, binding=NULL, collection=NULL) row when
  system_settings.fine_free_juvenile=true, preserving the existing waiver.

Postgres cannot drop enum values, so downgrade leaves bookbinding type behind
and only reverses table/column.
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


revision = "circulation_policy_001"
down_revision = "teacher_role_001"
branch_labels = None
depends_on = None


BOOK_BINDINGS = (
    "hardback",
    "paperback",
    "mass_market",
    "board_book",
    "spiral",
    "library_binding",
    "other",
)

# Mirrors app.models.catalog.ItemType. Listed explicitly so a future enum
# addition doesn't silently change the seed set without touching this migration.
ITEM_TYPES = (
    "book",
    "audiobook",
    "ebook",
    "dvd",
    "bluray",
    "cd",
    "vinyl",
    "magazine",
    "game",
    "equipment",
    "kit",
    "tool",
    "other",
)


def upgrade():
    bind = op.get_bind()

    # 1. bookbinding enum
    bookbinding = postgresql.ENUM(*BOOK_BINDINGS, name="bookbinding")
    bookbinding.create(bind, checkfirst=True)

    # 2. catalog_items.binding (nullable; only meaningful when item_type='book')
    op.add_column(
        "catalog_items",
        sa.Column(
            "binding",
            postgresql.ENUM(*BOOK_BINDINGS, name="bookbinding", create_type=False),
            nullable=True,
        ),
    )
    op.create_index(
        "ix_catalog_items_binding",
        "catalog_items",
        ["binding"],
        postgresql_where=sa.text("binding IS NOT NULL"),
    )

    # 3. circulation_policy table
    op.create_table(
        "circulation_policy",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "library_system_id",
            sa.Integer(),
            sa.ForeignKey("library_systems.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "role",
            postgresql.ENUM(name="userrole", create_type=False),
            nullable=True,
        ),
        sa.Column(
            "item_type",
            postgresql.ENUM(name="itemtype", create_type=False),
            nullable=True,
        ),
        sa.Column(
            "binding",
            postgresql.ENUM(*BOOK_BINDINGS, name="bookbinding", create_type=False),
            nullable=True,
        ),
        sa.Column(
            "collection_id",
            sa.Integer(),
            sa.ForeignKey("collection.id", ondelete="CASCADE"),
            nullable=True,
        ),
        sa.Column("loan_period_days", sa.Integer(), nullable=True),
        sa.Column("max_renewals", sa.Integer(), nullable=True),
        sa.Column("overdue_fine_per_day", sa.Numeric(10, 2), nullable=True),
        sa.Column("max_fine", sa.Numeric(10, 2), nullable=True),
        sa.Column("grace_period_days", sa.Integer(), nullable=True),
        sa.Column("hold_pickup_days", sa.Integer(), nullable=True),
        sa.Column("fine_free", sa.Boolean(), nullable=True),
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # Postgres treats NULLs as distinct in UNIQUE; use COALESCE to enforce one
    # row per scope tuple including the all-NULL global default.
    op.execute(
        """
        CREATE UNIQUE INDEX uq_circulation_policy_scope
        ON circulation_policy (
            library_system_id,
            COALESCE(role::text, ''),
            COALESCE(item_type::text, ''),
            COALESCE(binding::text, ''),
            COALESCE(collection_id, 0)
        )
        """
    )

    # Hot-path resolver lookup. Active rows only.
    op.create_index(
        "ix_circ_policy_resolver",
        "circulation_policy",
        ["library_system_id", "item_type", "role", "binding", "collection_id"],
        postgresql_where=sa.text("active = TRUE"),
    )

    # 4. Seed format-only defaults per library_system from system_settings.
    seed_sql = """
        INSERT INTO circulation_policy (
            library_system_id, role, item_type, binding, collection_id,
            loan_period_days, max_renewals,
            overdue_fine_per_day, max_fine,
            grace_period_days, hold_pickup_days, fine_free,
            active, notes
        )
        SELECT
            ss.library_system_id,
            NULL::userrole,
            it.item_type::itemtype,
            NULL::bookbinding,
            NULL::integer,
            ss.default_loan_period_days,
            ss.default_renewal_limit,
            ss.default_overdue_fine_per_day,
            ss.default_max_fine,
            ss.grace_period_days,
            ss.hold_pickup_days,
            FALSE,
            TRUE,
            'Seeded from system_settings on ' || now()::date
        FROM system_settings ss
        CROSS JOIN (VALUES {item_type_values}) AS it(item_type)
    """.format(
        item_type_values=", ".join(f"('{t}')" for t in ITEM_TYPES)
    )
    op.execute(seed_sql)

    # 5. Backfill fine_free_juvenile -> (role='child', fine_free=TRUE) row.
    op.execute(
        """
        INSERT INTO circulation_policy (
            library_system_id, role, item_type, binding, collection_id,
            fine_free, active, notes
        )
        SELECT
            ss.library_system_id,
            'child'::userrole,
            NULL::itemtype,
            NULL::bookbinding,
            NULL::integer,
            TRUE,
            TRUE,
            'Backfilled from system_settings.fine_free_juvenile'
        FROM system_settings ss
        WHERE ss.fine_free_juvenile = TRUE
        """
    )


def downgrade():
    op.drop_index("ix_circ_policy_resolver", table_name="circulation_policy")
    op.execute("DROP INDEX IF EXISTS uq_circulation_policy_scope")
    op.drop_table("circulation_policy")
    op.drop_index("ix_catalog_items_binding", table_name="catalog_items")
    op.drop_column("catalog_items", "binding")
    op.execute("DROP TYPE IF EXISTS bookbinding")
