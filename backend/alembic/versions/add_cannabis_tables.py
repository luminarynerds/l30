"""Add comprehensive cannabis strains and community features tables.

Revision ID: cannabis_main_tables
Revises: add_patron_search_indexes
Create Date: 2025-02-02 02:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'cannabis_main_tables'
down_revision = 'add_patron_search_indexes'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create custom enum types
    straintype_enum = postgresql.ENUM('indica', 'sativa', 'hybrid', 'hybrid_indica', 'hybrid_sativa', name='straintype', create_type=False)
    growdifficulty_enum = postgresql.ENUM('easy', 'moderate', 'difficult', 'expert', name='growdifficulty', create_type=False)
    educationresourcetype_enum = postgresql.ENUM('article', 'video', 'guide', 'infographic', 'faq', 'research_summary', name='educationresourcetype', create_type=False)
    educationtopic_enum = postgresql.ENUM('cannabis_101', 'consumption_methods', 'dosing_guidelines', 'harm_reduction', 'drug_interactions', 'responsible_use', 'impairment_laws', 'storage_safety', 'medical_cannabis', 'legal_information', 'youth_education', 'research_updates', 'terpene_education', 'cultivation', name='educationtopic', create_type=False)
    consumptionmethod_enum = postgresql.ENUM('flower', 'edibles', 'tinctures', 'topicals', 'vaporizer', 'concentrates', 'capsules', 'beverages', name='consumptionmethod', create_type=False)
    reviewstatus_enum = postgresql.ENUM('pending', 'approved', 'rejected', 'flagged', name='reviewstatus', create_type=False)
    discussioncategory_enum = postgresql.ENUM('general', 'medical_experiences', 'strain_reviews', 'cultivation', 'cooking_edibles', 'policy_discussion', 'support', name='discussioncategory', create_type=False)
    cannabiseventtype_enum = postgresql.ENUM('educational', 'book_club', 'healthcare_workshop', 'dispensary_info', 'policy_forum', 'support_group', name='cannabiseventtype', create_type=False)

    straintype_enum.create(op.get_bind(), checkfirst=True)
    growdifficulty_enum.create(op.get_bind(), checkfirst=True)
    educationresourcetype_enum.create(op.get_bind(), checkfirst=True)
    educationtopic_enum.create(op.get_bind(), checkfirst=True)
    consumptionmethod_enum.create(op.get_bind(), checkfirst=True)
    reviewstatus_enum.create(op.get_bind(), checkfirst=True)
    discussioncategory_enum.create(op.get_bind(), checkfirst=True)
    cannabiseventtype_enum.create(op.get_bind(), checkfirst=True)

    # Create cannabis_strains table
    op.create_table(
        'cannabis_strains',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('alternate_names', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('slug', sa.String(length=200), nullable=False),
        sa.Column('strain_type', sa.Enum('indica', 'sativa', 'hybrid', 'hybrid_indica', 'hybrid_sativa', name='straintype', create_type=False), nullable=False),
        sa.Column('thc_min', sa.Float(), nullable=True),
        sa.Column('thc_max', sa.Float(), nullable=True),
        sa.Column('cbd_min', sa.Float(), nullable=True),
        sa.Column('cbd_max', sa.Float(), nullable=True),
        sa.Column('cbg_percentage', sa.Float(), nullable=True),
        sa.Column('cbn_percentage', sa.Float(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('short_description', sa.String(length=500), nullable=True),
        sa.Column('medical_disclaimer', sa.Text(), server_default='This information is for educational purposes only. Consult a healthcare provider for medical advice.', nullable=True),
        sa.Column('parent_strain_1_id', sa.Integer(), nullable=True),
        sa.Column('parent_strain_2_id', sa.Integer(), nullable=True),
        sa.Column('breeder', sa.String(length=200), nullable=True),
        sa.Column('origin', sa.String(length=200), nullable=True),
        sa.Column('genetics_description', sa.Text(), nullable=True),
        sa.Column('grow_difficulty', sa.Enum('easy', 'moderate', 'difficult', 'expert', name='growdifficulty', create_type=False), nullable=True),
        sa.Column('flowering_time_min', sa.Integer(), nullable=True),
        sa.Column('flowering_time_max', sa.Integer(), nullable=True),
        sa.Column('yield_indoor', sa.String(length=100), nullable=True),
        sa.Column('yield_outdoor', sa.String(length=100), nullable=True),
        sa.Column('plant_height', sa.String(length=100), nullable=True),
        sa.Column('cultivation_notes', sa.Text(), nullable=True),
        sa.Column('effects', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('medical_uses', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('flavor_profiles', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('negative_effects', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('leafly_url', sa.String(length=500), nullable=True),
        sa.Column('wikileaf_url', sa.String(length=500), nullable=True),
        sa.Column('external_id', sa.String(length=100), nullable=True),
        sa.Column('average_rating', sa.Float(), nullable=True),
        sa.Column('review_count', sa.Integer(), server_default='0', nullable=True),
        sa.Column('image_url', sa.String(length=500), nullable=True),
        sa.Column('thumbnail_url', sa.String(length=500), nullable=True),
        sa.Column('is_verified', sa.Boolean(), server_default='false', nullable=True),
        sa.Column('is_published', sa.Boolean(), server_default='true', nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('verified_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint('thc_min IS NULL OR thc_min >= 0', name='check_thc_min_positive'),
        sa.CheckConstraint('thc_max IS NULL OR thc_max <= 100', name='check_thc_max_valid'),
        sa.CheckConstraint('cbd_min IS NULL OR cbd_min >= 0', name='check_cbd_min_positive'),
        sa.CheckConstraint('cbd_max IS NULL OR cbd_max <= 100', name='check_cbd_max_valid'),
        sa.CheckConstraint('average_rating IS NULL OR (average_rating >= 1 AND average_rating <= 5)', name='check_rating_range'),
        sa.ForeignKeyConstraint(['parent_strain_1_id'], ['cannabis_strains.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['parent_strain_2_id'], ['cannabis_strains.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('slug', name='uq_cannabis_strains_slug'),
    )
    op.create_index(op.f('ix_cannabis_strains_name'), 'cannabis_strains', ['name'], unique=False)
    op.create_index(op.f('ix_cannabis_strains_slug'), 'cannabis_strains', ['slug'], unique=False)
    op.create_index(op.f('ix_cannabis_strains_strain_type'), 'cannabis_strains', ['strain_type'], unique=False)
    op.create_index(op.f('ix_cannabis_strains_created_by_id'), 'cannabis_strains', ['created_by_id'], unique=False)
    op.create_index(op.f('ix_cannabis_strains_parent_strain_1_id'), 'cannabis_strains', ['parent_strain_1_id'], unique=False)
    op.create_index(op.f('ix_cannabis_strains_parent_strain_2_id'), 'cannabis_strains', ['parent_strain_2_id'], unique=False)
    op.create_index(op.f('ix_cannabis_strains_external_id'), 'cannabis_strains', ['external_id'], unique=False)

    # Create terpene_profiles table
    op.create_table(
        'terpene_profiles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('strain_id', sa.Integer(), nullable=False),
        sa.Column('terpene_name', sa.String(length=100), nullable=False),
        sa.Column('percentage', sa.Float(), nullable=True),
        sa.Column('is_dominant', sa.Boolean(), server_default='false', nullable=True),
        sa.Column('effects', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('aroma', sa.String(length=200), nullable=True),
        sa.Column('also_found_in', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('potential_benefits', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint('percentage IS NULL OR (percentage >= 0 AND percentage <= 100)', name='check_percentage_valid'),
        sa.ForeignKeyConstraint(['strain_id'], ['cannabis_strains.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('strain_id', 'terpene_name', name='uq_strain_terpene'),
    )
    op.create_index(op.f('ix_terpene_profiles_strain_id'), 'terpene_profiles', ['strain_id'], unique=False)
    op.create_index(op.f('ix_terpene_profiles_terpene_name'), 'terpene_profiles', ['terpene_name'], unique=False)

    # Create strain_reviews table
    op.create_table(
        'strain_reviews',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('strain_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('rating', sa.Integer(), nullable=False),
        sa.Column('effects_experienced', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('medical_benefits', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('consumption_method', sa.Enum('flower', 'edibles', 'tinctures', 'topicals', 'vaporizer', 'concentrates', 'capsules', 'beverages', name='consumptionmethod', create_type=False), nullable=True),
        sa.Column('review_text', sa.Text(), nullable=True),
        sa.Column('title', sa.String(length=200), nullable=True),
        sa.Column('pros', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('cons', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=True),
        sa.Column('status', sa.Enum('pending', 'approved', 'rejected', 'flagged', name='reviewstatus', create_type=False), server_default='pending', nullable=False),
        sa.Column('moderated_by_id', sa.Integer(), nullable=True),
        sa.Column('moderated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('moderation_notes', sa.Text(), nullable=True),
        sa.Column('rejection_reason', sa.String(length=500), nullable=True),
        sa.Column('helpful_count', sa.Integer(), server_default='0', nullable=True),
        sa.Column('report_count', sa.Integer(), server_default='0', nullable=True),
        sa.Column('edited_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('edited_by_id', sa.Integer(), nullable=True),
        sa.Column('edit_count', sa.Integer(), server_default='0', nullable=True),
        sa.Column('is_deleted', sa.Boolean(), server_default='false', nullable=True),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('deleted_by_id', sa.Integer(), nullable=True),
        sa.Column('deletion_reason', sa.String(length=500), nullable=True),
        sa.Column('is_anonymous', sa.Boolean(), server_default='false', nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint('rating >= 1 AND rating <= 5', name='check_review_rating_range'),
        sa.ForeignKeyConstraint(['strain_id'], ['cannabis_strains.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['moderated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['edited_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['deleted_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('strain_id', 'user_id', name='uq_strain_user_review'),
    )
    op.create_index(op.f('ix_strain_reviews_strain_id'), 'strain_reviews', ['strain_id'], unique=False)
    op.create_index(op.f('ix_strain_reviews_user_id'), 'strain_reviews', ['user_id'], unique=False)
    op.create_index(op.f('ix_strain_reviews_status'), 'strain_reviews', ['status'], unique=False)
    op.create_index(op.f('ix_strain_reviews_is_deleted'), 'strain_reviews', ['is_deleted'], unique=False)

    # Create cannabis_discussion_threads table
    op.create_table(
        'cannabis_discussion_threads',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('category', sa.Enum('general', 'medical_experiences', 'strain_reviews', 'cultivation', 'cooking_edibles', 'policy_discussion', 'support', name='discussioncategory', create_type=False), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('strain_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('pending', 'approved', 'rejected', 'flagged', name='reviewstatus', create_type=False), server_default='pending', nullable=False),
        sa.Column('is_pinned', sa.Boolean(), server_default='false', nullable=True),
        sa.Column('is_locked', sa.Boolean(), server_default='false', nullable=True),
        sa.Column('moderated_by_id', sa.Integer(), nullable=True),
        sa.Column('moderated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reply_count', sa.Integer(), server_default='0', nullable=True),
        sa.Column('view_count', sa.Integer(), server_default='0', nullable=True),
        sa.Column('last_reply_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['moderated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['strain_id'], ['cannabis_strains.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_cannabis_discussion_threads_category'), 'cannabis_discussion_threads', ['category'], unique=False)
    op.create_index(op.f('ix_cannabis_discussion_threads_user_id'), 'cannabis_discussion_threads', ['user_id'], unique=False)
    op.create_index(op.f('ix_cannabis_discussion_threads_status'), 'cannabis_discussion_threads', ['status'], unique=False)

    # Create patron_age_verifications table
    op.create_table(
        'patron_age_verifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('verified_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('user_agent', sa.String(length=500), nullable=True),
        sa.Column('terms_acknowledged', sa.Boolean(), server_default='true', nullable=True),
        sa.Column('terms_version', sa.String(length=50), nullable=True),
        sa.Column('privacy_policy_acknowledged', sa.Boolean(), server_default='true', nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=True),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id'),
    )
    op.create_index(op.f('ix_patron_age_verifications_user_id'), 'patron_age_verifications', ['user_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_patron_age_verifications_user_id'), table_name='patron_age_verifications')
    op.drop_table('patron_age_verifications')
    op.drop_index(op.f('ix_cannabis_discussion_threads_status'), table_name='cannabis_discussion_threads')
    op.drop_index(op.f('ix_cannabis_discussion_threads_user_id'), table_name='cannabis_discussion_threads')
    op.drop_index(op.f('ix_cannabis_discussion_threads_category'), table_name='cannabis_discussion_threads')
    op.drop_table('cannabis_discussion_threads')
    op.drop_index(op.f('ix_strain_reviews_is_deleted'), table_name='strain_reviews')
    op.drop_index(op.f('ix_strain_reviews_status'), table_name='strain_reviews')
    op.drop_index(op.f('ix_strain_reviews_user_id'), table_name='strain_reviews')
    op.drop_index(op.f('ix_strain_reviews_strain_id'), table_name='strain_reviews')
    op.drop_table('strain_reviews')
    op.drop_index(op.f('ix_terpene_profiles_terpene_name'), table_name='terpene_profiles')
    op.drop_index(op.f('ix_terpene_profiles_strain_id'), table_name='terpene_profiles')
    op.drop_table('terpene_profiles')
    op.drop_index(op.f('ix_cannabis_strains_external_id'), table_name='cannabis_strains')
    op.drop_index(op.f('ix_cannabis_strains_parent_strain_2_id'), table_name='cannabis_strains')
    op.drop_index(op.f('ix_cannabis_strains_parent_strain_1_id'), table_name='cannabis_strains')
    op.drop_index(op.f('ix_cannabis_strains_created_by_id'), table_name='cannabis_strains')
    op.drop_index(op.f('ix_cannabis_strains_strain_type'), table_name='cannabis_strains')
    op.drop_index(op.f('ix_cannabis_strains_slug'), table_name='cannabis_strains')
    op.drop_index(op.f('ix_cannabis_strains_name'), table_name='cannabis_strains')
    op.drop_table('cannabis_strains')
