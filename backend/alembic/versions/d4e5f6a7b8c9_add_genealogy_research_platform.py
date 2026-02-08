"""
add_genealogy_research_platform

Revision ID: d4e5f6a7b8c9
Revises: cac407a9437b
Create Date: 2026-02-07 12:00:00.000000

Adds comprehensive genealogy research platform tables:
- Research projects with collaborative permissions
- Person records for family tree members
- Family relationships
- Document management with OCR metadata
- Timeline events
- Research notes
- Record linking engine
- DNA profiles and matches
- Research guidance suggestions
- External database references
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'd4e5f6a7b8c9'
down_revision: Union[str, None] = 'cac407a9437b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ========================================================================
    # Research Projects
    # ========================================================================
    op.create_table(
        'genealogy_research_projects',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('name', sa.String(255), nullable=False, index=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False, index=True),
        sa.Column('is_public', sa.Boolean(), default=False, index=True),
        sa.Column('allow_join_requests', sa.Boolean(), default=True),
        sa.Column('default_license', sa.String(100), default='CC-BY-4.0'),
        sa.Column('person_count', sa.Integer(), default=0),
        sa.Column('document_count', sa.Integer(), default=0),
        sa.Column('generation_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # ========================================================================
    # Project Collaborators
    # ========================================================================
    op.create_table(
        'genealogy_project_collaborators',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False, index=True),
        sa.Column('role', sa.String(20), nullable=False, default='viewer'),
        sa.Column('invited_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('accepted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint('project_id', 'user_id', name='unique_project_collaborator'),
    )

    # ========================================================================
    # Persons (Family Tree Members)
    # ========================================================================
    op.create_table(
        'genealogy_persons',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('given_names', sa.String(255), nullable=False, index=True),
        sa.Column('surname', sa.String(255), nullable=True, index=True),
        sa.Column('maiden_name', sa.String(255), nullable=True),
        sa.Column('suffix', sa.String(50), nullable=True),
        sa.Column('prefix', sa.String(50), nullable=True),
        sa.Column('nickname', sa.String(255), nullable=True),
        sa.Column('alternate_names', sa.Text(), nullable=True),
        sa.Column('birth_date', sa.String(100), nullable=True),
        sa.Column('birth_date_normalized', sa.Date(), nullable=True, index=True),
        sa.Column('birth_place', sa.String(500), nullable=True),
        sa.Column('birth_place_lat', sa.Float(), nullable=True),
        sa.Column('birth_place_lng', sa.Float(), nullable=True),
        sa.Column('death_date', sa.String(100), nullable=True),
        sa.Column('death_date_normalized', sa.Date(), nullable=True, index=True),
        sa.Column('death_place', sa.String(500), nullable=True),
        sa.Column('death_place_lat', sa.Float(), nullable=True),
        sa.Column('death_place_lng', sa.Float(), nullable=True),
        sa.Column('gender', sa.String(20), nullable=True, index=True),
        sa.Column('is_living', sa.Boolean(), default=False, index=True),
        sa.Column('occupation', sa.String(255), nullable=True),
        sa.Column('religion', sa.String(100), nullable=True),
        sa.Column('ethnicity', sa.String(100), nullable=True),
        sa.Column('nationality', sa.String(100), nullable=True),
        sa.Column('biography', sa.Text(), nullable=True),
        sa.Column('profile_photo_url', sa.String(500), nullable=True),
        sa.Column('confidence_level', sa.Integer(), default=50),
        sa.Column('is_verified', sa.Boolean(), default=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('ix_genealogy_persons_names', 'genealogy_persons', ['given_names', 'surname'])
    op.create_index('ix_genealogy_persons_project_surname', 'genealogy_persons', ['project_id', 'surname'])

    # ========================================================================
    # Family Relationships
    # ========================================================================
    op.create_table(
        'genealogy_family_relationships',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('person1_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('person2_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('relationship_type', sa.String(30), nullable=False, index=True),
        sa.Column('marriage_date', sa.String(100), nullable=True),
        sa.Column('marriage_place', sa.String(500), nullable=True),
        sa.Column('divorce_date', sa.String(100), nullable=True),
        sa.Column('is_current', sa.Boolean(), default=True),
        sa.Column('source_citation', sa.Text(), nullable=True),
        sa.Column('confidence_level', sa.Integer(), default=50),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.UniqueConstraint('person1_id', 'person2_id', 'relationship_type', name='unique_family_relationship'),
    )

    # ========================================================================
    # Documents
    # ========================================================================
    op.create_table(
        'genealogy_documents',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('uploaded_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('title', sa.String(500), nullable=False, index=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('document_type', sa.String(50), nullable=False, index=True),
        sa.Column('source_repository', sa.String(500), nullable=True),
        sa.Column('source_citation', sa.Text(), nullable=True),
        sa.Column('file_url', sa.String(1000), nullable=True),
        sa.Column('file_type', sa.String(50), nullable=True),
        sa.Column('file_size', sa.Integer(), nullable=True),
        sa.Column('thumbnail_url', sa.String(1000), nullable=True),
        sa.Column('ocr_text', sa.Text(), nullable=True),
        sa.Column('ocr_confidence', sa.Float(), nullable=True),
        sa.Column('ocr_language', sa.String(10), nullable=True),
        sa.Column('ocr_processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('document_date', sa.String(100), nullable=True),
        sa.Column('document_date_normalized', sa.Date(), nullable=True, index=True),
        sa.Column('document_location', sa.String(500), nullable=True),
        sa.Column('status', sa.String(20), default='uploaded', index=True),
        sa.Column('annotations', sa.Text(), nullable=True),
        sa.Column('tags', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('ix_genealogy_docs_project_type', 'genealogy_documents', ['project_id', 'document_type'])

    # ========================================================================
    # Person-Document Links
    # ========================================================================
    op.create_table(
        'genealogy_person_document_links',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('document_id', sa.Integer(), sa.ForeignKey('genealogy_documents.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('role_in_document', sa.String(100), nullable=True),
        sa.Column('page_number', sa.Integer(), nullable=True),
        sa.Column('excerpt', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.UniqueConstraint('person_id', 'document_id', name='unique_person_document'),
    )

    # ========================================================================
    # Timeline Events
    # ========================================================================
    op.create_table(
        'genealogy_timeline_events',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('event_type', sa.String(30), nullable=False, index=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('event_date', sa.String(100), nullable=True),
        sa.Column('event_date_normalized', sa.Date(), nullable=True, index=True),
        sa.Column('end_date', sa.String(100), nullable=True),
        sa.Column('end_date_normalized', sa.Date(), nullable=True),
        sa.Column('location', sa.String(500), nullable=True),
        sa.Column('latitude', sa.Float(), nullable=True),
        sa.Column('longitude', sa.Float(), nullable=True),
        sa.Column('source_document_id', sa.Integer(), sa.ForeignKey('genealogy_documents.id', ondelete='SET NULL'), nullable=True),
        sa.Column('source_citation', sa.Text(), nullable=True),
        sa.Column('confidence_level', sa.Integer(), default=50),
        sa.Column('media_url', sa.String(1000), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
    )
    op.create_index('ix_timeline_person_date', 'genealogy_timeline_events', ['person_id', 'event_date_normalized'])
    op.create_index('ix_timeline_project_type', 'genealogy_timeline_events', ['project_id', 'event_type'])

    # ========================================================================
    # Research Notes
    # ========================================================================
    op.create_table(
        'genealogy_research_notes',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('author_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False, index=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('note_type', sa.String(30), nullable=False, index=True),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='SET NULL'), nullable=True, index=True),
        sa.Column('document_id', sa.Integer(), sa.ForeignKey('genealogy_documents.id', ondelete='SET NULL'), nullable=True),
        sa.Column('sources', sa.Text(), nullable=True),
        sa.Column('is_resolved', sa.Boolean(), default=False, index=True),
        sa.Column('is_pinned', sa.Boolean(), default=False),
        sa.Column('priority', sa.Integer(), default=0),
        sa.Column('tags', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('ix_research_notes_project_type', 'genealogy_research_notes', ['project_id', 'note_type'])

    # ========================================================================
    # Record Links
    # ========================================================================
    op.create_table(
        'genealogy_record_links',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('source_document_id', sa.Integer(), sa.ForeignKey('genealogy_documents.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('target_document_id', sa.Integer(), sa.ForeignKey('genealogy_documents.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('source_person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('target_person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('similarity_score', sa.Float(), nullable=False, index=True),
        sa.Column('match_reasons', sa.Text(), nullable=True),
        sa.Column('matched_fields', sa.Text(), nullable=True),
        sa.Column('status', sa.String(20), default='suggested', index=True),
        sa.Column('reviewed_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reviewer_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
    )
    op.create_index('ix_record_links_project_status', 'genealogy_record_links', ['project_id', 'status'])

    # ========================================================================
    # DNA Profiles
    # ========================================================================
    op.create_table(
        'genealogy_dna_profiles',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('test_type', sa.String(20), nullable=False, index=True),
        sa.Column('testing_company', sa.String(255), nullable=True),
        sa.Column('kit_number', sa.String(100), nullable=True),
        sa.Column('test_date', sa.Date(), nullable=True),
        sa.Column('haplogroup', sa.String(100), nullable=True),
        sa.Column('ethnicity_estimate', sa.Text(), nullable=True),
        sa.Column('raw_data_file_url', sa.String(1000), nullable=True),
        sa.Column('gedcom_file_url', sa.String(1000), nullable=True),
        sa.Column('consent_given', sa.Boolean(), default=False),
        sa.Column('consent_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('consent_scope', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.UniqueConstraint('person_id', 'test_type', name='unique_person_dna_test'),
    )

    # ========================================================================
    # DNA Matches
    # ========================================================================
    op.create_table(
        'genealogy_dna_matches',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('profile1_id', sa.Integer(), sa.ForeignKey('genealogy_dna_profiles.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('profile2_id', sa.Integer(), sa.ForeignKey('genealogy_dna_profiles.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('shared_centimorgans', sa.Float(), nullable=True),
        sa.Column('shared_segments', sa.Integer(), nullable=True),
        sa.Column('longest_segment', sa.Float(), nullable=True),
        sa.Column('predicted_relationship', sa.String(255), nullable=True),
        sa.Column('confidence_level', sa.Float(), nullable=True),
        sa.Column('status', sa.String(20), default='new', index=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint('profile1_id', 'profile2_id', name='unique_dna_match'),
    )
    op.create_index('ix_dna_matches_shared_cm', 'genealogy_dna_matches', ['shared_centimorgans'])

    # ========================================================================
    # Research Guidance Suggestions
    # ========================================================================
    op.create_table(
        'genealogy_research_guidance',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='SET NULL'), nullable=True, index=True),
        sa.Column('suggestion_type', sa.String(30), nullable=False, index=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('rationale', sa.Text(), nullable=True),
        sa.Column('suggested_database', sa.String(30), nullable=True),
        sa.Column('suggested_record_type', sa.String(100), nullable=True),
        sa.Column('suggested_search_terms', sa.Text(), nullable=True),
        sa.Column('suggested_location', sa.String(500), nullable=True),
        sa.Column('suggested_date_range', sa.String(100), nullable=True),
        sa.Column('priority', sa.Integer(), default=0, index=True),
        sa.Column('is_dismissed', sa.Boolean(), default=False, index=True),
        sa.Column('is_completed', sa.Boolean(), default=False, index=True),
        sa.Column('completed_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
    )

    # ========================================================================
    # External Record References
    # ========================================================================
    op.create_table(
        'genealogy_external_references',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('project_id', sa.Integer(), sa.ForeignKey('genealogy_research_projects.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('genealogy_persons.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('document_id', sa.Integer(), sa.ForeignKey('genealogy_documents.id', ondelete='CASCADE'), nullable=True),
        sa.Column('source', sa.String(30), nullable=False),
        sa.Column('external_id', sa.String(500), nullable=False, index=True),
        sa.Column('external_url', sa.String(1000), nullable=True),
        sa.Column('record_title', sa.String(500), nullable=True),
        sa.Column('record_type', sa.String(100), nullable=True),
        sa.Column('last_synced_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('sync_status', sa.String(50), default='manual'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.UniqueConstraint('person_id', 'source', 'external_id', name='unique_external_ref'),
    )
    op.create_index('ix_external_refs_source', 'genealogy_external_references', ['source'])


def downgrade() -> None:
    op.drop_table('genealogy_external_references')
    op.drop_table('genealogy_research_guidance')
    op.drop_table('genealogy_dna_matches')
    op.drop_table('genealogy_dna_profiles')
    op.drop_table('genealogy_record_links')
    op.drop_table('genealogy_research_notes')
    op.drop_table('genealogy_timeline_events')
    op.drop_table('genealogy_person_document_links')
    op.drop_table('genealogy_documents')
    op.drop_table('genealogy_family_relationships')
    op.drop_table('genealogy_persons')
    op.drop_table('genealogy_project_collaborators')
    op.drop_table('genealogy_research_projects')
