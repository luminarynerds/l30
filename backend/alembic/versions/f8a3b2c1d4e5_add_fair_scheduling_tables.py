"""
add fair scheduling tables

Revision ID: f8a3b2c1d4e5
Revises: b7e3f1a2c4d5
Create Date: 2026-02-07 10:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'f8a3b2c1d4e5'
down_revision: Union[str, None] = 'b7e3f1a2c4d5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Schedule Generations (constraint solver runs)
    op.create_table('schedule_generations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=False),
        sa.Column('generated_by_id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('status', sa.String(20), nullable=False, server_default='pending'),
        sa.Column('solver_config', postgresql.JSON(), nullable=False, server_default='{}'),
        sa.Column('objective_value', sa.Float(), nullable=True),
        sa.Column('solve_time_seconds', sa.Float(), nullable=True),
        sa.Column('total_shifts_assigned', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_violations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('fairness_score', sa.Float(), nullable=True),
        sa.Column('constraint_summary', postgresql.JSON(), nullable=True),
        sa.Column('is_published', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('published_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('published_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id']),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id']),
        sa.ForeignKeyConstraint(['published_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_schedule_generations_branch_period', 'schedule_generations', ['branch_id', 'period_start', 'period_end'])
    op.create_index('ix_schedule_generations_status', 'schedule_generations', ['status'])

    # Schedule Explanations (transparency)
    op.create_table('schedule_explanations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('generation_id', sa.Integer(), nullable=False),
        sa.Column('shift_id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('explanation_type', sa.String(50), nullable=False),
        sa.Column('explanation_text', sa.Text(), nullable=False),
        sa.Column('contributing_factors', postgresql.JSON(), nullable=False, server_default='[]'),
        sa.Column('fairness_impact', sa.Float(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['generation_id'], ['schedule_generations.id']),
        sa.ForeignKeyConstraint(['shift_id'], ['staff_shifts.id']),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_schedule_explanations_staff', 'schedule_explanations', ['staff_id', 'generation_id'])

    # Learned Preferences
    op.create_table('learned_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('preference_category', sa.String(50), nullable=False),
        sa.Column('preference_value', sa.String(100), nullable=False),
        sa.Column('preference_strength', sa.Float(), nullable=False),
        sa.Column('confidence', sa.Float(), nullable=False),
        sa.Column('evidence', postgresql.JSON(), nullable=False, server_default='[]'),
        sa.Column('data_start_date', sa.Date(), nullable=False),
        sa.Column('data_end_date', sa.Date(), nullable=False),
        sa.Column('sample_size', sa.Integer(), nullable=False),
        sa.Column('is_confirmed', sa.Boolean(), nullable=True),
        sa.Column('confirmed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('calculated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('staff_id', 'preference_category', 'preference_value', name='uq_learned_pref_staff_cat_val'),
    )
    op.create_index('ix_learned_preferences_staff_cat', 'learned_preferences', ['staff_id', 'preference_category'])

    # Staff Fatigue Records
    op.create_table('staff_fatigue_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('record_date', sa.Date(), nullable=False),
        sa.Column('fatigue_level', sa.String(20), nullable=False),
        sa.Column('fatigue_score', sa.Float(), nullable=False),
        sa.Column('consecutive_days_worked', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('hours_last_7_days', sa.Float(), nullable=False, server_default='0'),
        sa.Column('hours_last_14_days', sa.Float(), nullable=False, server_default='0'),
        sa.Column('closing_shifts_last_7_days', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('short_turnarounds_last_14_days', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('overtime_hours_last_30_days', sa.Float(), nullable=False, server_default='0'),
        sa.Column('days_since_last_day_off', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('weekend_shifts_last_30_days', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('fatigue_trend', sa.String(20), nullable=True),
        sa.Column('alert_triggered', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('alert_message', sa.Text(), nullable=True),
        sa.Column('calculated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('staff_id', 'record_date', name='uq_fatigue_staff_date'),
    )
    op.create_index('ix_staff_fatigue_staff_date', 'staff_fatigue_records', ['staff_id', 'record_date'])

    # Callout Coverage Requests
    op.create_table('callout_coverage_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=False),
        sa.Column('original_shift_id', sa.Integer(), nullable=False),
        sa.Column('callout_staff_id', sa.Integer(), nullable=False),
        sa.Column('callout_reason', sa.String(200), nullable=True),
        sa.Column('callout_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('shift_date', sa.Date(), nullable=False),
        sa.Column('shift_start', sa.Time(), nullable=False),
        sa.Column('shift_end', sa.Time(), nullable=False),
        sa.Column('status', sa.String(20), nullable=False, server_default='open'),
        sa.Column('urgency', sa.String(20), nullable=False),
        sa.Column('staff_contacted', postgresql.JSON(), nullable=False, server_default='[]'),
        sa.Column('staff_contacted_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('auto_match_attempted', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('covering_staff_id', sa.Integer(), nullable=True),
        sa.Column('covering_shift_id', sa.Integer(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('handled_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id']),
        sa.ForeignKeyConstraint(['original_shift_id'], ['staff_shifts.id']),
        sa.ForeignKeyConstraint(['callout_staff_id'], ['users.id']),
        sa.ForeignKeyConstraint(['covering_staff_id'], ['users.id']),
        sa.ForeignKeyConstraint(['covering_shift_id'], ['staff_shifts.id']),
        sa.ForeignKeyConstraint(['handled_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_callout_coverage_branch_date', 'callout_coverage_requests', ['branch_id', 'shift_date'])
    op.create_index('ix_callout_coverage_status', 'callout_coverage_requests', ['status'])

    # Payroll Records
    op.create_table('payroll_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('shift_id', sa.Integer(), nullable=False),
        sa.Column('pay_period_start', sa.Date(), nullable=False),
        sa.Column('pay_period_end', sa.Date(), nullable=False),
        sa.Column('regular_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('overtime_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('holiday_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('weekend_differential_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('evening_differential_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('overtime_multiplier', sa.Float(), nullable=False, server_default='1.5'),
        sa.Column('holiday_multiplier', sa.Float(), nullable=False, server_default='2.0'),
        sa.Column('weekend_differential', sa.Float(), nullable=False, server_default='1.1'),
        sa.Column('evening_differential', sa.Float(), nullable=False, server_default='1.15'),
        sa.Column('export_status', sa.String(20), nullable=False, server_default='pending'),
        sa.Column('exported_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('export_batch_id', sa.String(100), nullable=True),
        sa.Column('payroll_system_ref', sa.String(200), nullable=True),
        sa.Column('scheduled_hours', sa.Float(), nullable=False),
        sa.Column('actual_hours', sa.Float(), nullable=True),
        sa.Column('discrepancy_notes', sa.Text(), nullable=True),
        sa.Column('is_approved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id']),
        sa.ForeignKeyConstraint(['shift_id'], ['staff_shifts.id']),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('staff_id', 'shift_id', name='uq_payroll_staff_shift'),
    )
    op.create_index('ix_payroll_staff_period', 'payroll_records', ['staff_id', 'pay_period_start'])
    op.create_index('ix_payroll_export_status', 'payroll_records', ['export_status'])

    # Payroll Export Batches
    op.create_table('payroll_export_batches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('batch_id', sa.String(100), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('pay_period_start', sa.Date(), nullable=False),
        sa.Column('pay_period_end', sa.Date(), nullable=False),
        sa.Column('total_records', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_regular_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('total_overtime_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('total_holiday_hours', sa.Float(), nullable=False, server_default='0'),
        sa.Column('export_status', sa.String(20), nullable=False, server_default='pending'),
        sa.Column('export_format', sa.String(50), nullable=False, server_default='csv'),
        sa.Column('exported_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('exported_by_id', sa.Integer(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id']),
        sa.ForeignKeyConstraint(['exported_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('batch_id'),
    )
    op.create_index('ix_payroll_batch_period', 'payroll_export_batches', ['pay_period_start', 'pay_period_end'])

    # Staff Scheduling Profiles
    op.create_table('staff_scheduling_profiles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('employment_type', sa.String(20), nullable=False),
        sa.Column('contracted_hours_per_week', sa.Float(), nullable=False),
        sa.Column('min_hours_per_week', sa.Float(), nullable=False),
        sa.Column('max_hours_per_week', sa.Float(), nullable=False),
        sa.Column('skills', postgresql.JSON(), nullable=False, server_default='[]'),
        sa.Column('hire_date', sa.Date(), nullable=True),
        sa.Column('seniority_level', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('max_consecutive_days', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('min_hours_between_shifts', sa.Float(), nullable=False, server_default='10'),
        sa.Column('max_weekend_shifts_per_month', sa.Integer(), nullable=False, server_default='4'),
        sa.Column('max_closing_shifts_per_week', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('desirable_shift_score', sa.Float(), nullable=False, server_default='50'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id']),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('staff_id'),
    )
    op.create_index('ix_scheduling_profile_employment', 'staff_scheduling_profiles', ['employment_type'])
    op.create_index('ix_scheduling_profile_active', 'staff_scheduling_profiles', ['is_active'])


def downgrade() -> None:
    op.drop_table('staff_scheduling_profiles')
    op.drop_table('payroll_export_batches')
    op.drop_table('payroll_records')
    op.drop_table('callout_coverage_requests')
    op.drop_table('staff_fatigue_records')
    op.drop_table('learned_preferences')
    op.drop_table('schedule_explanations')
    op.drop_table('schedule_generations')
