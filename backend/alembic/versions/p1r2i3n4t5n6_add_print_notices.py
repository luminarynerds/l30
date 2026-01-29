"""add print notices

Revision ID: p1r2i3n4t5n6
Revises: add_event_tags
Create Date: 2026-01-29 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'p1r2i3n4t5n6'
down_revision = 'add_event_tags'
branch_labels = None
depends_on = None


def upgrade():
    # Create enum types for print notices
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE noticepreference AS ENUM (
                'email',
                'sms',
                'print',
                'none'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE addressstatus AS ENUM (
                'valid',
                'unverified',
                'returned_mail',
                'invalid'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE printnoticetype AS ENUM (
                'overdue',
                'fine',
                'hold_ready',
                'account_expiring',
                'account_blocked',
                'welcome',
                'custom'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE printnoticestatus AS ENUM (
                'pending',
                'batched',
                'printed',
                'mailed',
                'delivered',
                'returned',
                'cancelled'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE printnoticebatchstatus AS ENUM (
                'open',
                'closed',
                'printing',
                'printed',
                'mailed',
                'completed'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    # Add notice preference and address fields to users table
    op.add_column('users', sa.Column('notice_preference', sa.Enum(
        'email', 'sms', 'print', 'none',
        name='noticepreference', create_type=False
    ), server_default='email', nullable=False))

    op.add_column('users', sa.Column('address_line1', sa.String(100), nullable=True))
    op.add_column('users', sa.Column('address_line2', sa.String(100), nullable=True))
    op.add_column('users', sa.Column('city', sa.String(100), nullable=True))
    op.add_column('users', sa.Column('state', sa.String(2), nullable=True))
    op.add_column('users', sa.Column('zip_code', sa.String(10), nullable=True))
    op.add_column('users', sa.Column('country', sa.String(50), server_default='USA', nullable=True))

    op.add_column('users', sa.Column('address_status', sa.Enum(
        'valid', 'unverified', 'returned_mail', 'invalid',
        name='addressstatus', create_type=False
    ), server_default='unverified', nullable=False))
    op.add_column('users', sa.Column('address_verified_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('users', sa.Column('address_returned_mail_count', sa.Integer(), server_default='0', nullable=False))
    op.add_column('users', sa.Column('address_last_returned_at', sa.DateTime(timezone=True), nullable=True))

    # Create print_notice_batches table
    op.create_table(
        'print_notice_batches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('batch_number', sa.String(50), nullable=False),
        sa.Column('name', sa.String(200), nullable=True),
        sa.Column('status', sa.Enum(
            'open', 'closed', 'printing', 'printed', 'mailed', 'completed',
            name='printnoticebatchstatus', create_type=False
        ), server_default='open', nullable=False),
        sa.Column('notice_types', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('auto_close_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notice_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('page_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('total_print_cost', sa.Numeric(10, 2), server_default='0.00', nullable=False),
        sa.Column('total_postage_cost', sa.Numeric(10, 2), server_default='0.00', nullable=False),
        sa.Column('merged_pdf_path', sa.String(500), nullable=True),
        sa.Column('manifest_pdf_path', sa.String(500), nullable=True),
        sa.Column('opened_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('closed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('printed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('mailed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('closed_by_id', sa.Integer(), nullable=True),
        sa.Column('printed_by_id', sa.Integer(), nullable=True),
        sa.Column('mailed_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['closed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['printed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['mailed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_print_notice_batches_batch_number', 'print_notice_batches', ['batch_number'], unique=True)
    op.create_index('ix_print_notice_batches_status', 'print_notice_batches', ['status'])

    # Create print_notices table
    op.create_table(
        'print_notices',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('notice_type', sa.Enum(
            'overdue', 'fine', 'hold_ready', 'account_expiring', 'account_blocked', 'welcome', 'custom',
            name='printnoticetype', create_type=False
        ), nullable=False),
        sa.Column('status', sa.Enum(
            'pending', 'batched', 'printed', 'mailed', 'delivered', 'returned', 'cancelled',
            name='printnoticestatus', create_type=False
        ), server_default='pending', nullable=False),
        sa.Column('batch_id', sa.Integer(), nullable=True),
        sa.Column('merge_key', sa.String(100), nullable=True),
        sa.Column('recipient_name', sa.String(200), nullable=False),
        sa.Column('address_line1', sa.String(100), nullable=False),
        sa.Column('address_line2', sa.String(100), nullable=True),
        sa.Column('city', sa.String(100), nullable=False),
        sa.Column('state', sa.String(2), nullable=False),
        sa.Column('zip_code', sa.String(10), nullable=False),
        sa.Column('country', sa.String(50), server_default='USA', nullable=False),
        sa.Column('subject', sa.String(255), nullable=False),
        sa.Column('body_html', sa.Text(), nullable=False),
        sa.Column('context_data', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('checkout_id', sa.Integer(), nullable=True),
        sa.Column('hold_id', sa.Integer(), nullable=True),
        sa.Column('fine_id', sa.Integer(), nullable=True),
        sa.Column('pdf_file_path', sa.String(500), nullable=True),
        sa.Column('pdf_generated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('print_cost', sa.Numeric(10, 2), server_default='0.00', nullable=False),
        sa.Column('postage_cost', sa.Numeric(10, 2), server_default='0.00', nullable=False),
        sa.Column('pages', sa.Integer(), server_default='1', nullable=False),
        sa.Column('scheduled_for', sa.DateTime(timezone=True), nullable=True),
        sa.Column('printed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('mailed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('returned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('return_reason', sa.String(255), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('printed_by_id', sa.Integer(), nullable=True),
        sa.Column('mailed_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['batch_id'], ['print_notice_batches.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checkout_id'], ['checkouts.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['hold_id'], ['holds.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['fine_id'], ['fines.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['printed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['mailed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_print_notices_patron_id', 'print_notices', ['patron_id'])
    op.create_index('ix_print_notices_notice_type', 'print_notices', ['notice_type'])
    op.create_index('ix_print_notices_status', 'print_notices', ['status'])
    op.create_index('ix_print_notices_batch_id', 'print_notices', ['batch_id'])
    op.create_index('ix_print_notices_merge_key', 'print_notices', ['merge_key'])

    # Create print_notice_cost_config table
    op.create_table(
        'print_notice_cost_config',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('cost_per_page', sa.Numeric(10, 4), server_default='0.0500', nullable=False),
        sa.Column('first_class_letter', sa.Numeric(10, 2), server_default='0.68', nullable=False),
        sa.Column('first_class_large_envelope', sa.Numeric(10, 2), server_default='1.50', nullable=False),
        sa.Column('presort_standard', sa.Numeric(10, 2), server_default='0.45', nullable=False),
        sa.Column('large_envelope_page_threshold', sa.Integer(), server_default='6', nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('effective_from', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('effective_to', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_print_notice_cost_config_is_active', 'print_notice_cost_config', ['is_active'])

    # Create print_notice_history table
    op.create_table(
        'print_notice_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('notice_id', sa.Integer(), nullable=True),
        sa.Column('batch_id', sa.Integer(), nullable=True),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('patron_name', sa.String(200), nullable=False),
        sa.Column('patron_library_card', sa.String(50), nullable=True),
        sa.Column('notice_type', sa.Enum(
            'overdue', 'fine', 'hold_ready', 'account_expiring', 'account_blocked', 'welcome', 'custom',
            name='printnoticetype', create_type=False
        ), nullable=False),
        sa.Column('subject', sa.String(255), nullable=False),
        sa.Column('mailing_address', sa.Text(), nullable=False),
        sa.Column('final_status', sa.String(50), nullable=False),
        sa.Column('mailed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('returned', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('return_reason', sa.String(255), nullable=True),
        sa.Column('total_cost', sa.Numeric(10, 2), nullable=False),
        sa.Column('context_summary', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_print_notice_history_notice_id', 'print_notice_history', ['notice_id'])
    op.create_index('ix_print_notice_history_batch_id', 'print_notice_history', ['batch_id'])
    op.create_index('ix_print_notice_history_patron_id', 'print_notice_history', ['patron_id'])
    op.create_index('ix_print_notice_history_notice_type', 'print_notice_history', ['notice_type'])
    op.create_index('ix_print_notice_history_mailed_at', 'print_notice_history', ['mailed_at'])


def downgrade():
    # Drop tables
    op.drop_table('print_notice_history')
    op.drop_table('print_notice_cost_config')
    op.drop_table('print_notices')
    op.drop_table('print_notice_batches')

    # Drop columns from users
    op.drop_column('users', 'address_last_returned_at')
    op.drop_column('users', 'address_returned_mail_count')
    op.drop_column('users', 'address_verified_at')
    op.drop_column('users', 'address_status')
    op.drop_column('users', 'country')
    op.drop_column('users', 'zip_code')
    op.drop_column('users', 'state')
    op.drop_column('users', 'city')
    op.drop_column('users', 'address_line2')
    op.drop_column('users', 'address_line1')
    op.drop_column('users', 'notice_preference')

    # Drop enum types
    op.execute('DROP TYPE printnoticebatchstatus')
    op.execute('DROP TYPE printnoticestatus')
    op.execute('DROP TYPE printnoticetype')
    op.execute('DROP TYPE addressstatus')
    op.execute('DROP TYPE noticepreference')
