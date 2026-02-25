"""Create patron purchase request and decline reason template tables

Revision ID: 20260225_purchase_requests
Revises: 20260224_merge_heads
Create Date: 2026-02-25 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '20260225_purchase_requests'
down_revision: Union[str, None] = '20260224_merge_heads'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create patron_purchase_requests table
    op.execute("""
        CREATE TABLE IF NOT EXISTS patron_purchase_requests (
            id SERIAL PRIMARY KEY,
            patron_id INTEGER NOT NULL REFERENCES users(id),
            title VARCHAR(500) NOT NULL,
            author VARCHAR(255),
            isbn VARCHAR(20),
            material_type VARCHAR(20) NOT NULL DEFAULT 'book',
            publisher VARCHAR(255),
            publication_year INTEGER,
            patron_notes TEXT,
            status VARCHAR(30) NOT NULL DEFAULT 'pending',
            reviewed_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            reviewed_at TIMESTAMP WITH TIME ZONE,
            staff_notes TEXT,
            decline_reason TEXT,
            duplicate_of_catalog_id INTEGER REFERENCES catalog_items(id) ON DELETE SET NULL,
            duplicate_check_done BOOLEAN NOT NULL DEFAULT false,
            review_source_rating FLOAT,
            review_source_data TEXT,
            review_source_checked BOOLEAN NOT NULL DEFAULT false,
            purchase_order_id INTEGER REFERENCES purchase_orders(id) ON DELETE SET NULL,
            ordered_notified BOOLEAN NOT NULL DEFAULT false,
            received_notified BOOLEAN NOT NULL DEFAULT false,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
        )
    """)

    # Create indexes
    op.execute("CREATE INDEX IF NOT EXISTS ix_patron_purchase_requests_id ON patron_purchase_requests(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_patron_purchase_requests_patron_id ON patron_purchase_requests(patron_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_patron_purchase_requests_isbn ON patron_purchase_requests(isbn)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_patron_purchase_requests_status ON patron_purchase_requests(status)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_patron_purchase_requests_reviewed_by_id ON patron_purchase_requests(reviewed_by_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_patron_purchase_requests_purchase_order_id ON patron_purchase_requests(purchase_order_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_purchase_request_patron_status ON patron_purchase_requests(patron_id, status)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_purchase_request_title_author ON patron_purchase_requests(title, author)")

    # Create decline_reason_templates table
    op.execute("""
        CREATE TABLE IF NOT EXISTS decline_reason_templates (
            id SERIAL PRIMARY KEY,
            label VARCHAR(100) NOT NULL UNIQUE,
            message TEXT NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT true,
            usage_count INTEGER NOT NULL DEFAULT 0,
            created_by_id INTEGER NOT NULL REFERENCES users(id),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
        )
    """)

    op.execute("CREATE INDEX IF NOT EXISTS ix_decline_reason_templates_id ON decline_reason_templates(id)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS patron_purchase_requests CASCADE")
    op.execute("DROP TABLE IF EXISTS decline_reason_templates CASCADE")
