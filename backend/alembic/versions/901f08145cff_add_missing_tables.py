"""
add_missing_tables

Revision ID: 901f08145cff
Revises: 05f18b90504c
Create Date: 2026-02-18 13:30:42.597654

Rewritten to use raw SQL with IF NOT EXISTS for idempotent execution.
Circular FK dependencies are resolved by adding those constraints after all tables exist.
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '901f08145cff'
down_revision: Union[str, None] = '05f18b90504c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# ---------------------------------------------------------------------------
# Helper: safely create a PG enum type (no IF NOT EXISTS for CREATE TYPE)
# ---------------------------------------------------------------------------
def _create_enum_safe(name: str, values: list[str]) -> str:
    val_str = ", ".join(f"'{v}'" for v in values)
    return (
        f"DO $$ BEGIN "
        f"CREATE TYPE {name} AS ENUM ({val_str}); "
        f"EXCEPTION WHEN duplicate_object THEN NULL; "
        f"END $$;"
    )


# ---------------------------------------------------------------------------
# Helper: safely add a FK constraint using DO/EXCEPTION block
# ---------------------------------------------------------------------------
def _add_fk_safe(constraint_name: str, src_table: str, src_col: str,
                 ref_table: str, ref_col: str, on_delete: str = "SET NULL") -> str:
    return (
        f"DO $$ BEGIN "
        f"ALTER TABLE {src_table} ADD CONSTRAINT {constraint_name} "
        f"FOREIGN KEY ({src_col}) REFERENCES {ref_table}({ref_col}) ON DELETE {on_delete}; "
        f"EXCEPTION WHEN duplicate_object THEN NULL; "
        f"END $$;"
    )


def upgrade() -> None:
    # ==================================================================
    # PHASE 1: Create all enum types
    # ==================================================================
    enum_types = {
        "agegroup": [
            "babies", "toddlers", "twos", "threes", "fours",
            "fives_and_up", "preschool", "school_age", "families",
        ],
        "communicationtype": [
            "email", "sms", "phone", "in_app", "social_media", "mail",
        ],
        "documenttype": [
            "policy", "procedure", "regulation", "statute", "ordinance",
            "guideline", "agreement", "contract", "memo", "resolution",
            "bylaw", "handbook", "code_of_conduct",
        ],
        "documentcategory": [
            "governance", "hr_employment", "patron_services", "privacy_data",
            "intellectual_property", "facilities", "finance", "safety_security",
            "technology", "collections", "accessibility", "youth_services",
            "procurement", "volunteer_management",
        ],
        "documentstatus": [
            "draft", "in_review", "approved", "active", "archived",
            "superseded", "obsolete",
        ],
        "auditeventtype": [
            "created", "updated", "deleted", "approved", "rejected",
            "published", "archived", "reviewed", "version_created",
            "status_changed",
        ],
        "reviewfrequency": [
            "annual", "biannual", "quarterly", "monthly", "as_needed",
            "triennial",
        ],
        "reviewstatus": [
            "pending", "in_progress", "completed", "approved", "rejected",
            "deferred",
        ],
        "enforcementaction": [
            "warning", "training_required", "policy_review",
            "corrective_action", "suspension", "termination", "escalation",
        ],
        "volunteerapplicationstatus": [
            "draft", "submitted", "under_review", "approved", "denied",
            "withdrawn",
        ],
        "volunteerstatus": [
            "pending_background", "pending_training", "active", "inactive",
            "on_leave", "suspended", "terminated",
        ],
        "volunteerrolecategory": [
            "delivery", "programming", "tech_support", "shelving",
            "reader_advisory", "administrative", "patron_services",
            "community_outreach", "cataloging", "makerspace", "other",
        ],
        "appreciationtype": [
            "thank_you_email", "certificate", "badge", "award",
            "public_recognition", "gift", "event_invitation",
        ],
        "availabilitytype": [
            "specific_days", "flexible", "weekend_only", "weekday_only",
            "on_call",
        ],
        "backgroundcheckstatus": [
            "not_started", "in_progress", "clear", "issues", "expired",
            "denied",
        ],
        "alertseverity": [
            "critical", "high", "medium", "low", "info",
        ],
        "alertstatus": [
            "active", "acknowledged", "resolved", "dismissed", "escalated",
        ],
        "shiftsignupstatus": [
            "confirmed", "pending", "cancelled", "completed", "no_show",
        ],
        "shiftswapclaimstatus": [
            "pending", "approved", "completed", "cancelled", "rejected",
        ],
        "swapmatchstatus": [
            "pending_notification", "notified", "accepted", "rejected",
            "completed",
        ],
        "trainingstatus": [
            "not_started", "in_progress", "completed", "overdue", "expired",
        ],
        "milestonetype": [
            "hours_25", "hours_50", "hours_100", "hours_250", "hours_500",
            "hours_1000", "shifts_10", "shifts_50", "years_1", "years_5",
        ],
        "hourlogstatus": [
            "pending", "submitted", "verified", "rejected",
        ],
        "notificationtype": [
            "new_match", "match_accepted", "match_rejected", "swap_claimed",
            "swap_expiring", "claim_approved", "claim_rejected",
        ],
        "storytimesessionstatus": [
            "scheduled", "cancelled_weather", "cancelled_other", "completed",
            "in_progress",
        ],
        "communicationtemplate": [
            "session_reminder", "weather_cancellation", "theme_preview",
            "activity_follow_up", "feedback_request", "special_announcement",
        ],
        "repeatattendeestatus": [
            "regular", "frequent", "devoted", "super_fan",
        ],
        "attendeetype": [
            "child", "caregiver",
        ],
    }

    for type_name, values in enum_types.items():
        op.execute(sa.text(_create_enum_safe(type_name, values)))

    # ==================================================================
    # PHASE 2: Create all tables (without circular FK columns)
    # ==================================================================

    # --- caregiver_contacts ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS caregiver_contacts (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            phone VARCHAR(20),
            child_name VARCHAR(255),
            child_age_group agegroup,
            preferred_contact_method communicationtype NOT NULL,
            opt_in_reminders BOOLEAN,
            opt_in_theme_previews BOOLEAN,
            opt_in_feedback BOOLEAN,
            opt_in_announcements BOOLEAN,
            interested_themes VARCHAR[] NOT NULL,
            interested_age_groups VARCHAR[] NOT NULL,
            sessions_attended INTEGER NOT NULL,
            last_contact_date DATE
        )
    """))

    # --- legal_documents (current_version_id FK added later) ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS legal_documents (
            id SERIAL PRIMARY KEY,
            title VARCHAR(500) NOT NULL,
            document_number VARCHAR(100),
            document_type documenttype NOT NULL,
            category documentcategory NOT NULL,
            description TEXT,
            purpose TEXT,
            scope TEXT,
            status documentstatus NOT NULL,
            current_version_id INTEGER,
            effective_date DATE,
            expiration_date DATE,
            last_reviewed_date DATE,
            next_review_date DATE,
            authority_source VARCHAR(200),
            authority_citation TEXT,
            responsible_department VARCHAR(200),
            owner_id INTEGER,
            supersedes_document_id INTEGER,
            parent_document_id INTEGER,
            tags VARCHAR[],
            keywords VARCHAR[],
            approval_required BOOLEAN,
            approved_by_id INTEGER,
            approved_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now(),
            created_by_id INTEGER
        )
    """))

    # --- document_versions ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS document_versions (
            id SERIAL PRIMARY KEY,
            document_id INTEGER NOT NULL,
            version_number VARCHAR(50) NOT NULL,
            major_version INTEGER NOT NULL,
            minor_version INTEGER NOT NULL,
            content TEXT,
            file_url VARCHAR(500),
            file_hash VARCHAR(128),
            change_summary TEXT NOT NULL,
            changes_from_previous JSONB,
            is_current BOOLEAN,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            created_by_id INTEGER,
            CONSTRAINT uq_doc_version UNIQUE (document_id, version_number)
        )
    """))

    # --- institutional_cards (current_deposit_id FK added later) ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS institutional_cards (
            id SERIAL PRIMARY KEY,
            partner_id INTEGER NOT NULL,
            card_number VARCHAR(50) NOT NULL UNIQUE,
            status VARCHAR(50) NOT NULL,
            card_name VARCHAR(200) NOT NULL,
            authorized_users JSONB,
            requires_pin BOOLEAN,
            pin_hash VARCHAR(255),
            checkout_limit INTEGER,
            hold_limit INTEGER,
            loan_period_days INTEGER,
            renewal_limit INTEGER,
            exempt_from_fines BOOLEAN,
            fine_cap DOUBLE PRECISION,
            deposit_required BOOLEAN,
            deposit_amount DOUBLE PRECISION,
            current_deposit_id INTEGER,
            issued_date DATE NOT NULL,
            expiry_date DATE,
            last_renewal_date DATE,
            total_checkouts INTEGER,
            current_checkouts INTEGER,
            current_holds INTEGER,
            current_fines DOUBLE PRECISION,
            notes TEXT,
            issued_by_id INTEGER
        )
    """))

    # --- outreach_deposits ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS outreach_deposits (
            id SERIAL PRIMARY KEY,
            partner_id INTEGER NOT NULL,
            deposit_type VARCHAR(50) NOT NULL,
            status VARCHAR(50) NOT NULL,
            amount DOUBLE PRECISION NOT NULL,
            amount_applied DOUBLE PRECISION,
            amount_refunded DOUBLE PRECISION,
            payment_method VARCHAR(50),
            payment_reference VARCHAR(100),
            receipt_number VARCHAR(100),
            institutional_card_id INTEGER,
            bulk_checkout_id INTEGER,
            collected_date DATE NOT NULL,
            refund_date DATE,
            expiry_date DATE,
            notes TEXT,
            refund_reason VARCHAR(500),
            collected_by_id INTEGER,
            refunded_by_id INTEGER
        )
    """))

    # --- document_audit_logs ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS document_audit_logs (
            id SERIAL PRIMARY KEY,
            document_id INTEGER,
            event_type auditeventtype NOT NULL,
            event_description TEXT NOT NULL,
            old_values JSONB,
            new_values JSONB,
            field_changes JSONB,
            user_id INTEGER,
            user_role VARCHAR(100),
            ip_address VARCHAR(50),
            additional_context JSONB,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))

    # --- document_review_cycles ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS document_review_cycles (
            id SERIAL PRIMARY KEY,
            document_id INTEGER NOT NULL,
            review_frequency reviewfrequency NOT NULL,
            scheduled_date DATE NOT NULL,
            started_date DATE,
            completed_date DATE,
            due_date DATE,
            status reviewstatus NOT NULL,
            assigned_to_id INTEGER,
            review_committee INTEGER[],
            outcome_summary TEXT,
            recommendations JSONB,
            action_items JSONB,
            reminder_sent BOOLEAN,
            last_reminder_date DATE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now(),
            created_by_id INTEGER
        )
    """))

    # --- policy_enforcement_tracking ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS policy_enforcement_tracking (
            id SERIAL PRIMARY KEY,
            document_id INTEGER,
            incident_date DATE NOT NULL,
            incident_description TEXT NOT NULL,
            policy_section_violated VARCHAR(200),
            staff_member_id INTEGER,
            department VARCHAR(200),
            action_taken enforcementaction NOT NULL,
            action_date DATE NOT NULL,
            action_details TEXT,
            follow_up_required BOOLEAN,
            follow_up_date DATE,
            follow_up_notes TEXT,
            is_resolved BOOLEAN,
            resolution_date DATE,
            resolution_notes TEXT,
            is_confidential BOOLEAN,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now(),
            created_by_id INTEGER
        )
    """))

    # --- volunteer_applications ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS volunteer_applications (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            status volunteerapplicationstatus NOT NULL,
            preferred_roles VARCHAR[] NOT NULL,
            why_volunteer TEXT NOT NULL,
            previous_volunteer_experience TEXT,
            preferred_days VARCHAR[] NOT NULL,
            availability_hours_per_week INTEGER NOT NULL,
            volunteer_start_date DATE,
            expected_duration_months INTEGER,
            can_drive BOOLEAN,
            has_vehicle BOOLEAN,
            background_check_consent BOOLEAN,
            references_provided BOOLEAN,
            submitted_at TIMESTAMPTZ,
            reviewed_by_id INTEGER,
            reviewed_at TIMESTAMPTZ,
            review_notes TEXT,
            denial_reason TEXT
        )
    """))

    # --- volunteers ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS volunteers (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            status volunteerstatus NOT NULL,
            primary_role_category volunteerrolecategory NOT NULL,
            secondary_role_categories VARCHAR[] NOT NULL,
            phone VARCHAR(20) NOT NULL,
            emergency_contact_name VARCHAR(200),
            emergency_contact_phone VARCHAR(20),
            emergency_contact_relationship VARCHAR(100),
            preferred_frequency VARCHAR(50),
            max_hours_per_week INTEGER NOT NULL,
            start_date DATE,
            expected_end_date DATE,
            total_hours DOUBLE PRECISION NOT NULL,
            total_shifts INTEGER NOT NULL,
            last_active_at TIMESTAMPTZ,
            driving_required BOOLEAN,
            has_vehicle BOOLEAN,
            background_check_required BOOLEAN,
            approved_at TIMESTAMPTZ,
            approved_by_id INTEGER
        )
    """))

    # --- appreciation_records ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS appreciation_records (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            appreciation_type appreciationtype NOT NULL,
            description TEXT NOT NULL,
            reason TEXT,
            occasion VARCHAR(255),
            occasion_date DATE,
            given_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            given_by_id INTEGER,
            made_public BOOLEAN,
            public_announcement_date DATE,
            gift_description TEXT,
            certificate_title VARCHAR(255),
            badge_name VARCHAR(255)
        )
    """))

    # --- availability_preferences ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS availability_preferences (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            availability_type availabilitytype NOT NULL,
            available_days VARCHAR[] NOT NULL,
            available_time_start VARCHAR(10),
            available_time_end VARCHAR(10),
            max_hours_per_week INTEGER NOT NULL,
            max_hours_per_session INTEGER,
            min_hours_per_session DOUBLE PRECISION NOT NULL,
            preferred_locations VARCHAR[] NOT NULL,
            willing_to_travel BOOLEAN,
            max_travel_distance_miles INTEGER,
            prefers_recurring_shifts BOOLEAN,
            prefers_flexible_shifts BOOLEAN
        )
    """))

    # --- background_checks ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS background_checks (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            status backgroundcheckstatus NOT NULL,
            check_type VARCHAR(100) NOT NULL,
            initiated_at TIMESTAMPTZ,
            completed_at TIMESTAMPTZ,
            expires_at DATE,
            provider_name VARCHAR(255),
            provider_reference_id VARCHAR(255),
            result_summary VARCHAR(50),
            issues_found VARCHAR[] NOT NULL,
            issues_description TEXT,
            clearance_notes TEXT,
            approved_by_id INTEGER,
            approved_at TIMESTAMPTZ,
            approval_notes TEXT
        )
    """))

    # --- compliance_alerts ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS compliance_alerts (
            id SERIAL PRIMARY KEY,
            title VARCHAR(500) NOT NULL,
            message TEXT NOT NULL,
            severity alertseverity NOT NULL,
            status alertstatus NOT NULL,
            document_id INTEGER,
            requirement_id INTEGER,
            review_cycle_id INTEGER,
            alert_type VARCHAR(100),
            due_date DATE,
            action_required TEXT,
            action_url VARCHAR(500),
            assigned_to_id INTEGER,
            acknowledged_by_id INTEGER,
            acknowledged_at TIMESTAMPTZ,
            resolved_by_id INTEGER,
            resolved_at TIMESTAMPTZ,
            resolution_notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """))

    # --- compliance_document_links ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS compliance_document_links (
            id SERIAL PRIMARY KEY,
            requirement_id INTEGER NOT NULL,
            document_id INTEGER NOT NULL,
            relationship_type VARCHAR(100),
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            created_by_id INTEGER,
            CONSTRAINT uq_compliance_doc_link UNIQUE (requirement_id, document_id)
        )
    """))

    # --- document_reviews ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS document_reviews (
            id SERIAL PRIMARY KEY,
            review_cycle_id INTEGER NOT NULL,
            reviewer_id INTEGER,
            review_date DATE NOT NULL,
            status reviewstatus NOT NULL,
            findings TEXT,
            recommendations TEXT,
            requires_update BOOLEAN,
            legal_accuracy_rating INTEGER,
            clarity_rating INTEGER,
            completeness_rating INTEGER,
            comments JSONB,
            approved BOOLEAN,
            approval_notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """))

    # --- recognition_awards ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS recognition_awards (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            award_name VARCHAR(255) NOT NULL,
            award_type appreciationtype NOT NULL,
            description TEXT,
            reason TEXT NOT NULL,
            awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            awarded_by_id INTEGER,
            presentation_details TEXT,
            public_announcement BOOLEAN
        )
    """))

    # --- reference_letters ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS reference_letters (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            purpose VARCHAR(255) NOT NULL,
            recipient_name VARCHAR(255),
            recipient_organization VARCHAR(255),
            letter_title VARCHAR(500) NOT NULL,
            letter_body TEXT NOT NULL,
            volunteer_total_hours DOUBLE PRECISION NOT NULL,
            volunteer_years_of_service DOUBLE PRECISION NOT NULL,
            volunteer_roles VARCHAR[] NOT NULL,
            key_achievements VARCHAR[] NOT NULL,
            generated_by_id INTEGER,
            generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            approved_by_id INTEGER,
            approved_at TIMESTAMPTZ,
            shared_with_volunteer_at TIMESTAMPTZ,
            sent_to_recipient_at TIMESTAMPTZ
        )
    """))

    # --- shift_signups ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS shift_signups (
            id SERIAL PRIMARY KEY,
            shift_id INTEGER NOT NULL,
            volunteer_id INTEGER NOT NULL,
            status shiftsignupstatus NOT NULL,
            signed_up_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            confirmed_at TIMESTAMPTZ,
            cancelled_at TIMESTAMPTZ,
            checked_in_at TIMESTAMPTZ,
            checked_out_at TIMESTAMPTZ,
            actual_hours DOUBLE PRECISION,
            completed_at TIMESTAMPTZ,
            cancellation_reason TEXT,
            staff_notes TEXT,
            CONSTRAINT uq_shift_volunteer UNIQUE (shift_id, volunteer_id)
        )
    """))

    # --- shift_swap_claims ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS shift_swap_claims (
            id SERIAL PRIMARY KEY,
            listing_id INTEGER NOT NULL,
            claimer_id INTEGER NOT NULL,
            status shiftswapclaimstatus NOT NULL,
            swap_shift_date DATE,
            swap_shift_start_time TIME,
            swap_shift_end_time TIME,
            message TEXT,
            approved_at TIMESTAMPTZ,
            approved_by_id INTEGER,
            approval_notes TEXT,
            rejected_at TIMESTAMPTZ,
            rejected_reason TEXT,
            completed_at TIMESTAMPTZ,
            CONSTRAINT uq_listing_claimer UNIQUE (listing_id, claimer_id)
        )
    """))

    # --- shift_swap_matches ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS shift_swap_matches (
            id SERIAL PRIMARY KEY,
            giver_listing_id INTEGER NOT NULL,
            taker_listing_id INTEGER NOT NULL,
            compatibility_score DOUBLE PRECISION NOT NULL,
            status swapmatchstatus NOT NULL,
            notified_at TIMESTAMPTZ,
            accepted_at TIMESTAMPTZ,
            rejected_at TIMESTAMPTZ,
            rejection_reason TEXT,
            CONSTRAINT uq_giver_taker_match UNIQUE (giver_listing_id, taker_listing_id)
        )
    """))

    # --- skill_matches ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS skill_matches (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            opportunity_id INTEGER NOT NULL,
            match_score DOUBLE PRECISION NOT NULL,
            matched_skills VARCHAR[] NOT NULL,
            missing_skills VARCHAR[] NOT NULL,
            interested BOOLEAN,
            interested_at TIMESTAMPTZ,
            CONSTRAINT uq_skill_match UNIQUE (volunteer_id, opportunity_id)
        )
    """))

    # --- training_records ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS training_records (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            training_type_id INTEGER NOT NULL,
            status trainingstatus NOT NULL,
            assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            started_at TIMESTAMPTZ,
            completed_at TIMESTAMPTZ,
            due_at TIMESTAMPTZ,
            expires_at DATE,
            trainer_id INTEGER,
            completion_notes TEXT,
            score DOUBLE PRECISION,
            renewal_required BOOLEAN,
            last_renewal_date DATE,
            CONSTRAINT uq_volunteer_training UNIQUE (volunteer_id, training_type_id)
        )
    """))

    # --- volunteer_communications ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS volunteer_communications (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            subject VARCHAR(500) NOT NULL,
            message_body TEXT NOT NULL,
            communication_type communicationtype NOT NULL,
            sent_by_id INTEGER,
            sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            read_at TIMESTAMPTZ,
            category VARCHAR(100),
            response_required BOOLEAN,
            responded_at TIMESTAMPTZ,
            response_content TEXT
        )
    """))

    # --- volunteer_milestones ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS volunteer_milestones (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            milestone_type milestonetype NOT NULL,
            achieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            achievement_value DOUBLE PRECISION,
            celebration_message TEXT,
            staff_recognition TEXT,
            public_recognition BOOLEAN,
            featured_on_social_media BOOLEAN
        )
    """))

    # --- volunteer_references ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS volunteer_references (
            id SERIAL PRIMARY KEY,
            application_id INTEGER NOT NULL,
            reference_name VARCHAR(200) NOT NULL,
            reference_relationship VARCHAR(100) NOT NULL,
            reference_email VARCHAR(255) NOT NULL,
            reference_phone VARCHAR(20),
            invited_at TIMESTAMPTZ,
            responded_at TIMESTAMPTZ,
            response_content TEXT
        )
    """))

    # --- volunteer_skills ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS volunteer_skills (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            skill_name VARCHAR(255) NOT NULL,
            proficiency_level VARCHAR(50) NOT NULL,
            years_of_experience DOUBLE PRECISION,
            description TEXT,
            verified BOOLEAN,
            CONSTRAINT uq_volunteer_skill UNIQUE (volunteer_id, skill_name)
        )
    """))

    # --- general_volunteer_hour_logs ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS general_volunteer_hour_logs (
            id SERIAL PRIMARY KEY,
            volunteer_id INTEGER NOT NULL,
            shift_signup_id INTEGER,
            log_date DATE NOT NULL,
            hours DOUBLE PRECISION NOT NULL,
            activity_type VARCHAR(100) NOT NULL,
            status hourlogstatus NOT NULL,
            description TEXT,
            submitted_by_volunteer_at TIMESTAMPTZ,
            verified_by_id INTEGER,
            verified_at TIMESTAMPTZ,
            verification_notes TEXT,
            rejected_reason TEXT
        )
    """))

    # --- programs (native_enum=False enums become VARCHAR) ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS programs (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            program_type VARCHAR(64) NOT NULL,
            audience VARCHAR(64) NOT NULL,
            program_date DATE NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME,
            branch_id INTEGER,
            location_name VARCHAR(255),
            is_virtual BOOLEAN NOT NULL,
            virtual_link VARCHAR(500),
            max_capacity INTEGER,
            registration_required BOOLEAN NOT NULL,
            expected_attendance INTEGER,
            actual_attendance INTEGER NOT NULL,
            status VARCHAR(64) NOT NULL,
            facilitator_id INTEGER,
            facilitator_name VARCHAR(255),
            registered_count INTEGER NOT NULL,
            attended_count INTEGER NOT NULL,
            attendance_by_age_group JSON,
            attendance_demographics JSON,
            notes TEXT,
            created_by_id INTEGER,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))

    # --- shift_swap_notifications ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS shift_swap_notifications (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            notification_type notificationtype NOT NULL,
            match_id INTEGER,
            listing_id INTEGER,
            claim_id INTEGER,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            is_read BOOLEAN,
            read_at TIMESTAMPTZ
        )
    """))

    # --- storytime_sessions ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS storytime_sessions (
            id SERIAL PRIMARY KEY,
            series_id INTEGER NOT NULL,
            session_date DATE NOT NULL,
            start_time TIMESTAMPTZ NOT NULL,
            end_time TIMESTAMPTZ,
            status storytimesessionstatus NOT NULL,
            theme_id INTEGER,
            book_ids INTEGER[] NOT NULL,
            assigned_leader_id INTEGER,
            sub_leader_id INTEGER,
            weather_alert VARCHAR(500),
            is_cancelled BOOLEAN,
            cancellation_reason VARCHAR(255),
            expected_attendance INTEGER,
            actual_attendance INTEGER NOT NULL,
            reminder_sent_at TIMESTAMPTZ,
            cancellation_notification_sent_at TIMESTAMPTZ
        )
    """))

    # --- board_document_versions ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS board_document_versions (
            id SERIAL PRIMARY KEY,
            document_id INTEGER NOT NULL,
            version_number INTEGER NOT NULL,
            file_url VARCHAR(1000) NOT NULL,
            file_size INTEGER,
            file_type VARCHAR(100),
            change_notes TEXT,
            created_by_id INTEGER,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))

    # --- caregiver_communications ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS caregiver_communications (
            id SERIAL PRIMARY KEY,
            caregiver_contact_id INTEGER NOT NULL,
            session_id INTEGER,
            communication_type communicationtemplate NOT NULL,
            contact_method communicationtype NOT NULL,
            subject VARCHAR(255),
            message TEXT NOT NULL,
            is_sent BOOLEAN,
            sent_at TIMESTAMPTZ,
            opened_at TIMESTAMPTZ,
            clicked_at TIMESTAMPTZ,
            responded BOOLEAN,
            response_received_at TIMESTAMPTZ,
            response_text TEXT
        )
    """))

    # --- outreach_notification_logs ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS outreach_notification_logs (
            id SERIAL PRIMARY KEY,
            template_id INTEGER,
            notification_type VARCHAR(50) NOT NULL,
            channel VARCHAR(20) NOT NULL,
            recipient_type VARCHAR(50),
            recipient_id INTEGER,
            recipient_email VARCHAR(255),
            recipient_phone VARCHAR(30),
            recipient_name VARCHAR(200),
            partner_id INTEGER,
            visit_id INTEGER,
            bulk_checkout_id INTEGER,
            deposit_id INTEGER,
            institutional_card_id INTEGER,
            subject VARCHAR(500),
            body TEXT,
            status VARCHAR(50),
            sent_at TIMESTAMPTZ,
            delivered_at TIMESTAMPTZ,
            failed_at TIMESTAMPTZ,
            failure_reason TEXT,
            external_message_id VARCHAR(255),
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            triggered_by VARCHAR(50),
            triggered_by_user_id INTEGER
        )
    """))

    # --- program_registrations (native_enum=False => VARCHAR) ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS program_registrations (
            id SERIAL PRIMARY KEY,
            program_id INTEGER NOT NULL,
            patron_id INTEGER,
            participant_name VARCHAR(255),
            participant_email VARCHAR(255),
            participant_phone VARCHAR(50),
            status VARCHAR(64) NOT NULL,
            registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            attended BOOLEAN NOT NULL,
            attended_at TIMESTAMPTZ,
            checked_in_by_id INTEGER,
            age_group VARCHAR(50),
            resident_status VARCHAR(50),
            demographics_data JSON,
            cancelled_at TIMESTAMPTZ,
            cancellation_reason VARCHAR(255),
            cancelled_by_id INTEGER,
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))

    # --- repeat_attendees ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS repeat_attendees (
            id SERIAL PRIMARY KEY,
            session_id INTEGER NOT NULL,
            caregiver_identifier VARCHAR(255) NOT NULL,
            caregiver_name VARCHAR(255),
            caregiver_email VARCHAR(255),
            total_sessions_attended INTEGER NOT NULL,
            last_attended_date DATE NOT NULL,
            first_attended_date DATE NOT NULL,
            recognition_status repeatattendeestatus NOT NULL,
            recognition_badges VARCHAR[] NOT NULL,
            recognition_announcement_sent BOOLEAN,
            prefers_contact BOOLEAN,
            theme_preferences VARCHAR[] NOT NULL
        )
    """))

    # --- storytime_attendance ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS storytime_attendance (
            id SERIAL PRIMARY KEY,
            session_id INTEGER NOT NULL,
            user_id INTEGER,
            child_name VARCHAR(255),
            caregiver_name VARCHAR(255),
            age_group agegroup,
            attendee_type attendeetype NOT NULL,
            is_first_time BOOLEAN,
            caregiver_email VARCHAR(255),
            caregiver_phone VARCHAR(20),
            feedback TEXT,
            rating INTEGER,
            checked_in_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))

    # --- sub_leader_assignments ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS sub_leader_assignments (
            id SERIAL PRIMARY KEY,
            session_id INTEGER NOT NULL,
            sub_leader_id INTEGER NOT NULL,
            confirmed BOOLEAN,
            confirmed_at TIMESTAMPTZ,
            completed BOOLEAN,
            completed_at TIMESTAMPTZ,
            rating INTEGER,
            feedback TEXT,
            special_instructions TEXT
        )
    """))

    # --- institutional_checkouts ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS institutional_checkouts (
            id SERIAL PRIMARY KEY,
            card_id INTEGER NOT NULL,
            checkout_id INTEGER,
            item_copy_id INTEGER,
            barcode VARCHAR(50),
            title VARCHAR(500),
            checked_out_by_name VARCHAR(200),
            checked_out_by_id INTEGER,
            checked_out_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            due_date TIMESTAMPTZ NOT NULL,
            returned_at TIMESTAMPTZ,
            status VARCHAR(50)
        )
    """))

    # --- deposit_applications ---
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS deposit_applications (
            id SERIAL PRIMARY KEY,
            deposit_id INTEGER NOT NULL,
            amount DOUBLE PRECISION NOT NULL,
            reason VARCHAR(500) NOT NULL,
            fine_id INTEGER,
            bulk_checkout_id INTEGER,
            applied_by_id INTEGER,
            applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            notes TEXT
        )
    """))

    # ==================================================================
    # PHASE 3: Create all indexes (IF NOT EXISTS)
    # ==================================================================

    # -- caregiver_contacts --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_caregiver_contacts_email ON caregiver_contacts (email)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_caregiver_contacts_id ON caregiver_contacts (id)"))

    # -- legal_documents --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_docs_next_review ON legal_documents (next_review_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_docs_status_category ON legal_documents (status, category)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_category ON legal_documents (category)"))
    op.execute(sa.text("CREATE UNIQUE INDEX IF NOT EXISTS ix_legal_documents_document_number ON legal_documents (document_number)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_document_type ON legal_documents (document_type)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_effective_date ON legal_documents (effective_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_expiration_date ON legal_documents (expiration_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_id ON legal_documents (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_next_review_date ON legal_documents (next_review_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_status ON legal_documents (status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_legal_documents_title ON legal_documents (title)"))

    # -- document_versions --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_doc_version_current ON document_versions (document_id, is_current)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_versions_document_id ON document_versions (document_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_versions_id ON document_versions (id)"))

    # -- institutional_cards --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_institutional_cards_id ON institutional_cards (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_institutional_cards_partner ON institutional_cards (partner_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_institutional_cards_status ON institutional_cards (status)"))

    # -- outreach_deposits --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_outreach_deposits_id ON outreach_deposits (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_outreach_deposits_partner_status ON outreach_deposits (partner_id, status)"))

    # -- document_audit_logs --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_audit_log_created ON document_audit_logs (created_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_audit_log_doc_event ON document_audit_logs (document_id, event_type)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_audit_logs_created_at ON document_audit_logs (created_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_audit_logs_document_id ON document_audit_logs (document_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_audit_logs_event_type ON document_audit_logs (event_type)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_audit_logs_id ON document_audit_logs (id)"))

    # -- document_review_cycles --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_review_cycles_document_id ON document_review_cycles (document_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_review_cycles_due_date ON document_review_cycles (due_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_review_cycles_id ON document_review_cycles (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_review_cycles_scheduled_date ON document_review_cycles (scheduled_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_review_cycles_status ON document_review_cycles (status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_review_cycle_scheduled ON document_review_cycles (scheduled_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_review_cycle_status_due ON document_review_cycles (status, due_date)"))

    # -- policy_enforcement_tracking --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_enforcement_incident_date ON policy_enforcement_tracking (incident_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_enforcement_resolved ON policy_enforcement_tracking (is_resolved)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_policy_enforcement_tracking_document_id ON policy_enforcement_tracking (document_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_policy_enforcement_tracking_id ON policy_enforcement_tracking (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_policy_enforcement_tracking_incident_date ON policy_enforcement_tracking (incident_date)"))

    # -- volunteer_applications --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_applications_id ON volunteer_applications (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_applications_status ON volunteer_applications (status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_applications_submitted ON volunteer_applications (submitted_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_applications_user_id ON volunteer_applications (user_id)"))

    # -- volunteers --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteers_id ON volunteers (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteers_primary_role ON volunteers (primary_role_category)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteers_status ON volunteers (status)"))
    op.execute(sa.text("CREATE UNIQUE INDEX IF NOT EXISTS ix_volunteers_user_id ON volunteers (user_id)"))

    # -- appreciation_records --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_appreciation_records_given_at ON appreciation_records (given_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_appreciation_records_id ON appreciation_records (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_appreciation_records_volunteer_id ON appreciation_records (volunteer_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_appreciation_records_volunteer_type ON appreciation_records (volunteer_id, appreciation_type)"))

    # -- availability_preferences --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_availability_preferences_id ON availability_preferences (id)"))
    op.execute(sa.text("CREATE UNIQUE INDEX IF NOT EXISTS ix_availability_preferences_volunteer_id ON availability_preferences (volunteer_id)"))

    # -- background_checks --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_background_checks_expires ON background_checks (expires_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_background_checks_id ON background_checks (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_background_checks_status ON background_checks (status)"))
    op.execute(sa.text("CREATE UNIQUE INDEX IF NOT EXISTS ix_background_checks_volunteer_id ON background_checks (volunteer_id)"))

    # -- compliance_alerts --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_alert_due_date ON compliance_alerts (due_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_alert_severity_status ON compliance_alerts (severity, status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_alerts_created_at ON compliance_alerts (created_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_alerts_document_id ON compliance_alerts (document_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_alerts_due_date ON compliance_alerts (due_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_alerts_id ON compliance_alerts (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_alerts_requirement_id ON compliance_alerts (requirement_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_alerts_severity ON compliance_alerts (severity)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_alerts_status ON compliance_alerts (status)"))

    # -- compliance_document_links --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_document_links_document_id ON compliance_document_links (document_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_document_links_id ON compliance_document_links (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_compliance_document_links_requirement_id ON compliance_document_links (requirement_id)"))

    # -- document_reviews --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_doc_review_cycle_reviewer ON document_reviews (review_cycle_id, reviewer_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_reviews_id ON document_reviews (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_reviews_review_cycle_id ON document_reviews (review_cycle_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_document_reviews_reviewer_id ON document_reviews (reviewer_id)"))

    # -- recognition_awards --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_recognition_awards_id ON recognition_awards (id)"))

    # -- reference_letters --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_reference_letters_id ON reference_letters (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_reference_letters_volunteer ON reference_letters (volunteer_id)"))

    # -- shift_signups --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_signups_id ON shift_signups (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_signups_status ON shift_signups (status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_signups_volunteer ON shift_signups (volunteer_id)"))

    # -- shift_swap_claims --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_claims_claimer_id ON shift_swap_claims (claimer_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_claims_id ON shift_swap_claims (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_claims_listing_claimer ON shift_swap_claims (listing_id, claimer_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_claims_listing_id ON shift_swap_claims (listing_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_claims_status ON shift_swap_claims (status)"))

    # -- shift_swap_matches --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_matches_giver_listing_id ON shift_swap_matches (giver_listing_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_matches_id ON shift_swap_matches (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_matches_score ON shift_swap_matches (compatibility_score)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_matches_status ON shift_swap_matches (status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_matches_taker_listing_id ON shift_swap_matches (taker_listing_id)"))

    # -- skill_matches --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_skill_matches_id ON skill_matches (id)"))

    # -- training_records --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_training_records_expires ON training_records (expires_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_training_records_id ON training_records (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_training_records_status ON training_records (status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_training_records_volunteer_id ON training_records (volunteer_id)"))

    # -- volunteer_communications --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_communications_id ON volunteer_communications (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_communications_volunteer_id ON volunteer_communications (volunteer_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_communications_volunteer_type ON volunteer_communications (volunteer_id, communication_type)"))

    # -- volunteer_milestones --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_milestones_id ON volunteer_milestones (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_milestones_volunteer_id ON volunteer_milestones (volunteer_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_milestones_volunteer_type ON volunteer_milestones (volunteer_id, milestone_type)"))

    # -- volunteer_references --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_references_application_id ON volunteer_references (application_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_references_id ON volunteer_references (id)"))

    # -- volunteer_skills --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_skills_id ON volunteer_skills (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_skills_volunteer_id ON volunteer_skills (volunteer_id)"))

    # -- general_volunteer_hour_logs --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_general_volunteer_hour_logs_id ON general_volunteer_hour_logs (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_general_volunteer_hour_logs_volunteer_id ON general_volunteer_hour_logs (volunteer_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_hour_logs_status ON general_volunteer_hour_logs (status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_volunteer_hour_logs_volunteer_date ON general_volunteer_hour_logs (volunteer_id, log_date)"))

    # -- programs --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_audience ON programs (audience)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_branch_id ON programs (branch_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_date_audience ON programs (program_date, audience)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_date_branch ON programs (program_date, branch_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_id ON programs (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_program_date ON programs (program_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_program_type ON programs (program_type)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_programs_status ON programs (status)"))

    # -- shift_swap_notifications --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_notifications_id ON shift_swap_notifications (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_notifications_is_read ON shift_swap_notifications (is_read)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_notifications_notification_type ON shift_swap_notifications (notification_type)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_notifications_type ON shift_swap_notifications (notification_type)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_notifications_user_id ON shift_swap_notifications (user_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_shift_swap_notifications_user_read ON shift_swap_notifications (user_id, is_read)"))

    # -- storytime_sessions --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_sessions_date ON storytime_sessions (session_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_sessions_id ON storytime_sessions (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_sessions_is_cancelled ON storytime_sessions (is_cancelled)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_sessions_series_id ON storytime_sessions (series_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_sessions_session_date ON storytime_sessions (session_date)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_sessions_status ON storytime_sessions (status)"))

    # -- board_document_versions --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_board_document_versions_created_by_id ON board_document_versions (created_by_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_board_document_versions_document_id ON board_document_versions (document_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_board_document_versions_id ON board_document_versions (id)"))

    # -- caregiver_communications --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_caregiver_communications_caregiver_contact_id ON caregiver_communications (caregiver_contact_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_caregiver_communications_id ON caregiver_communications (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_caregiver_communications_is_sent ON caregiver_communications (is_sent)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_caregiver_communications_sent ON caregiver_communications (is_sent)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_caregiver_communications_type ON caregiver_communications (communication_type)"))

    # -- outreach_notification_logs --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_notification_logs_created ON outreach_notification_logs (created_at)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_notification_logs_partner ON outreach_notification_logs (partner_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_notification_logs_type_status ON outreach_notification_logs (notification_type, status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_outreach_notification_logs_id ON outreach_notification_logs (id)"))

    # -- program_registrations --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_attended ON program_registrations (attended)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_id ON program_registrations (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_participant_email ON program_registrations (participant_email)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_patron ON program_registrations (patron_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_patron_id ON program_registrations (patron_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_program_id ON program_registrations (program_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_program_status ON program_registrations (program_id, status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_program_registrations_status ON program_registrations (status)"))

    # -- repeat_attendees --
    op.execute(sa.text("CREATE UNIQUE INDEX IF NOT EXISTS ix_repeat_attendees_caregiver_identifier ON repeat_attendees (caregiver_identifier)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_repeat_attendees_id ON repeat_attendees (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_repeat_attendees_recognition_status ON repeat_attendees (recognition_status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_repeat_attendees_status ON repeat_attendees (recognition_status)"))

    # -- storytime_attendance --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_attendance_id ON storytime_attendance (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_attendance_session ON storytime_attendance (session_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_attendance_session_id ON storytime_attendance (session_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_attendance_user ON storytime_attendance (user_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_storytime_attendance_user_id ON storytime_attendance (user_id)"))

    # -- sub_leader_assignments --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_sub_assignments_confirmed ON sub_leader_assignments (confirmed)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_sub_leader_assignments_id ON sub_leader_assignments (id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_sub_leader_assignments_session_id ON sub_leader_assignments (session_id)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_sub_leader_assignments_sub_leader_id ON sub_leader_assignments (sub_leader_id)"))

    # -- institutional_checkouts --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_institutional_checkouts_card_status ON institutional_checkouts (card_id, status)"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_institutional_checkouts_id ON institutional_checkouts (id)"))

    # -- deposit_applications --
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_deposit_applications_id ON deposit_applications (id)"))

    # ==================================================================
    # PHASE 4: Add all foreign key constraints (idempotent)
    # ==================================================================

    # -- caregiver_contacts: no FKs --

    # -- legal_documents FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_legal_documents_approved_by_id", "legal_documents", "approved_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_legal_documents_created_by_id", "legal_documents", "created_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_legal_documents_owner_id", "legal_documents", "owner_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_legal_documents_parent_document_id", "legal_documents", "parent_document_id",
        "legal_documents", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_legal_documents_supersedes_document_id", "legal_documents", "supersedes_document_id",
        "legal_documents", "id", "SET NULL")))

    # -- document_versions FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_document_versions_created_by_id", "document_versions", "created_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_document_versions_document_id", "document_versions", "document_id",
        "legal_documents", "id", "CASCADE")))

    # -- CIRCULAR FK: legal_documents.current_version_id -> document_versions.id --
    op.execute(sa.text(_add_fk_safe(
        "fk_legal_documents_current_version_id", "legal_documents", "current_version_id",
        "document_versions", "id", "SET NULL")))

    # -- institutional_cards FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_institutional_cards_issued_by_id", "institutional_cards", "issued_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_institutional_cards_partner_id", "institutional_cards", "partner_id",
        "outreach_partners", "id", "CASCADE")))

    # -- outreach_deposits FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_deposits_bulk_checkout_id", "outreach_deposits", "bulk_checkout_id",
        "bulk_checkouts", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_deposits_collected_by_id", "outreach_deposits", "collected_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_deposits_institutional_card_id", "outreach_deposits", "institutional_card_id",
        "institutional_cards", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_deposits_partner_id", "outreach_deposits", "partner_id",
        "outreach_partners", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_deposits_refunded_by_id", "outreach_deposits", "refunded_by_id",
        "users", "id", "SET NULL")))

    # -- CIRCULAR FK: institutional_cards.current_deposit_id -> outreach_deposits.id --
    op.execute(sa.text(_add_fk_safe(
        "fk_institutional_cards_current_deposit_id", "institutional_cards", "current_deposit_id",
        "outreach_deposits", "id", "SET NULL")))

    # -- document_audit_logs FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_document_audit_logs_document_id", "document_audit_logs", "document_id",
        "legal_documents", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_document_audit_logs_user_id", "document_audit_logs", "user_id",
        "users", "id", "SET NULL")))

    # -- document_review_cycles FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_document_review_cycles_assigned_to_id", "document_review_cycles", "assigned_to_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_document_review_cycles_created_by_id", "document_review_cycles", "created_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_document_review_cycles_document_id", "document_review_cycles", "document_id",
        "legal_documents", "id", "CASCADE")))

    # -- policy_enforcement_tracking FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_policy_enforcement_tracking_created_by_id", "policy_enforcement_tracking", "created_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_policy_enforcement_tracking_document_id", "policy_enforcement_tracking", "document_id",
        "legal_documents", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_policy_enforcement_tracking_staff_member_id", "policy_enforcement_tracking", "staff_member_id",
        "users", "id", "SET NULL")))

    # -- volunteer_applications FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteer_applications_reviewed_by_id", "volunteer_applications", "reviewed_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteer_applications_user_id", "volunteer_applications", "user_id",
        "users", "id", "CASCADE")))

    # -- volunteers FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteers_approved_by_id", "volunteers", "approved_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteers_user_id", "volunteers", "user_id",
        "users", "id", "CASCADE")))

    # -- appreciation_records FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_appreciation_records_given_by_id", "appreciation_records", "given_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_appreciation_records_volunteer_id", "appreciation_records", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- availability_preferences FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_availability_preferences_volunteer_id", "availability_preferences", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- background_checks FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_background_checks_approved_by_id", "background_checks", "approved_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_background_checks_volunteer_id", "background_checks", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- compliance_alerts FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_alerts_acknowledged_by_id", "compliance_alerts", "acknowledged_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_alerts_assigned_to_id", "compliance_alerts", "assigned_to_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_alerts_document_id", "compliance_alerts", "document_id",
        "legal_documents", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_alerts_requirement_id", "compliance_alerts", "requirement_id",
        "legal_compliance_requirements", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_alerts_resolved_by_id", "compliance_alerts", "resolved_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_alerts_review_cycle_id", "compliance_alerts", "review_cycle_id",
        "document_review_cycles", "id", "SET NULL")))

    # -- compliance_document_links FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_document_links_created_by_id", "compliance_document_links", "created_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_document_links_document_id", "compliance_document_links", "document_id",
        "legal_documents", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_compliance_document_links_requirement_id", "compliance_document_links", "requirement_id",
        "legal_compliance_requirements", "id", "CASCADE")))

    # -- document_reviews FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_document_reviews_review_cycle_id", "document_reviews", "review_cycle_id",
        "document_review_cycles", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_document_reviews_reviewer_id", "document_reviews", "reviewer_id",
        "users", "id", "SET NULL")))

    # -- recognition_awards FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_recognition_awards_awarded_by_id", "recognition_awards", "awarded_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_recognition_awards_volunteer_id", "recognition_awards", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- reference_letters FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_reference_letters_approved_by_id", "reference_letters", "approved_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_reference_letters_generated_by_id", "reference_letters", "generated_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_reference_letters_volunteer_id", "reference_letters", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- shift_signups FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_signups_shift_id", "shift_signups", "shift_id",
        "volunteer_shifts", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_signups_volunteer_id", "shift_signups", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- shift_swap_claims FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_claims_approved_by_id", "shift_swap_claims", "approved_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_claims_claimer_id", "shift_swap_claims", "claimer_id",
        "users", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_claims_listing_id", "shift_swap_claims", "listing_id",
        "shift_swap_listings", "id", "CASCADE")))

    # -- shift_swap_matches FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_matches_giver_listing_id", "shift_swap_matches", "giver_listing_id",
        "shift_swap_listings", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_matches_taker_listing_id", "shift_swap_matches", "taker_listing_id",
        "shift_swap_listings", "id", "CASCADE")))

    # -- skill_matches FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_skill_matches_opportunity_id", "skill_matches", "opportunity_id",
        "skill_opportunities", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_skill_matches_volunteer_id", "skill_matches", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- training_records FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_training_records_trainer_id", "training_records", "trainer_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_training_records_training_type_id", "training_records", "training_type_id",
        "training_types", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_training_records_volunteer_id", "training_records", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- volunteer_communications FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteer_communications_sent_by_id", "volunteer_communications", "sent_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteer_communications_volunteer_id", "volunteer_communications", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- volunteer_milestones FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteer_milestones_volunteer_id", "volunteer_milestones", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- volunteer_references FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteer_references_application_id", "volunteer_references", "application_id",
        "volunteer_applications", "id", "CASCADE")))

    # -- volunteer_skills FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_volunteer_skills_volunteer_id", "volunteer_skills", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- general_volunteer_hour_logs FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_general_volunteer_hour_logs_shift_signup_id", "general_volunteer_hour_logs", "shift_signup_id",
        "shift_signups", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_general_volunteer_hour_logs_verified_by_id", "general_volunteer_hour_logs", "verified_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_general_volunteer_hour_logs_volunteer_id", "general_volunteer_hour_logs", "volunteer_id",
        "volunteers", "id", "CASCADE")))

    # -- programs FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_programs_branch_id", "programs", "branch_id",
        "branches", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_programs_created_by_id", "programs", "created_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_programs_facilitator_id", "programs", "facilitator_id",
        "users", "id", "SET NULL")))

    # -- shift_swap_notifications FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_notifications_claim_id", "shift_swap_notifications", "claim_id",
        "shift_swap_claims", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_notifications_listing_id", "shift_swap_notifications", "listing_id",
        "shift_swap_listings", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_notifications_match_id", "shift_swap_notifications", "match_id",
        "shift_swap_matches", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_shift_swap_notifications_user_id", "shift_swap_notifications", "user_id",
        "users", "id", "CASCADE")))

    # -- storytime_sessions FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_storytime_sessions_assigned_leader_id", "storytime_sessions", "assigned_leader_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_storytime_sessions_series_id", "storytime_sessions", "series_id",
        "storytime_series", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_storytime_sessions_sub_leader_id", "storytime_sessions", "sub_leader_id",
        "storytime_sub_leaders", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_storytime_sessions_theme_id", "storytime_sessions", "theme_id",
        "storytime_themes", "id", "SET NULL")))

    # -- board_document_versions FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_board_document_versions_created_by_id", "board_document_versions", "created_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_board_document_versions_document_id", "board_document_versions", "document_id",
        "board_documents", "id", "CASCADE")))

    # -- caregiver_communications FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_caregiver_communications_caregiver_contact_id", "caregiver_communications", "caregiver_contact_id",
        "caregiver_contacts", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_caregiver_communications_session_id", "caregiver_communications", "session_id",
        "storytime_sessions", "id", "SET NULL")))

    # -- outreach_notification_logs FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_notification_logs_bulk_checkout_id", "outreach_notification_logs", "bulk_checkout_id",
        "bulk_checkouts", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_notification_logs_deposit_id", "outreach_notification_logs", "deposit_id",
        "outreach_deposits", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_notification_logs_institutional_card_id", "outreach_notification_logs", "institutional_card_id",
        "institutional_cards", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_notification_logs_partner_id", "outreach_notification_logs", "partner_id",
        "outreach_partners", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_notification_logs_template_id", "outreach_notification_logs", "template_id",
        "outreach_notification_templates", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_notification_logs_triggered_by_user_id", "outreach_notification_logs", "triggered_by_user_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_outreach_notification_logs_visit_id", "outreach_notification_logs", "visit_id",
        "outreach_visits", "id", "SET NULL")))

    # -- program_registrations FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_program_registrations_cancelled_by_id", "program_registrations", "cancelled_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_program_registrations_checked_in_by_id", "program_registrations", "checked_in_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_program_registrations_patron_id", "program_registrations", "patron_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_program_registrations_program_id", "program_registrations", "program_id",
        "programs", "id", "CASCADE")))

    # -- repeat_attendees FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_repeat_attendees_session_id", "repeat_attendees", "session_id",
        "storytime_sessions", "id", "CASCADE")))

    # -- storytime_attendance FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_storytime_attendance_session_id", "storytime_attendance", "session_id",
        "storytime_sessions", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_storytime_attendance_user_id", "storytime_attendance", "user_id",
        "users", "id", "CASCADE")))

    # -- sub_leader_assignments FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_sub_leader_assignments_session_id", "sub_leader_assignments", "session_id",
        "storytime_sessions", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_sub_leader_assignments_sub_leader_id", "sub_leader_assignments", "sub_leader_id",
        "storytime_sub_leaders", "id", "CASCADE")))

    # -- institutional_checkouts FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_institutional_checkouts_card_id", "institutional_checkouts", "card_id",
        "institutional_cards", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_institutional_checkouts_checked_out_by_id", "institutional_checkouts", "checked_out_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_institutional_checkouts_checkout_id", "institutional_checkouts", "checkout_id",
        "checkouts", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_institutional_checkouts_item_copy_id", "institutional_checkouts", "item_copy_id",
        "item_copies", "id", "SET NULL")))

    # -- deposit_applications FKs --
    op.execute(sa.text(_add_fk_safe(
        "fk_deposit_applications_applied_by_id", "deposit_applications", "applied_by_id",
        "users", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_deposit_applications_bulk_checkout_id", "deposit_applications", "bulk_checkout_id",
        "bulk_checkouts", "id", "SET NULL")))
    op.execute(sa.text(_add_fk_safe(
        "fk_deposit_applications_deposit_id", "deposit_applications", "deposit_id",
        "outreach_deposits", "id", "CASCADE")))
    op.execute(sa.text(_add_fk_safe(
        "fk_deposit_applications_fine_id", "deposit_applications", "fine_id",
        "fines", "id", "SET NULL")))


def downgrade() -> None:
    # Drop tables with FKs first, then base tables. CASCADE handles remaining deps.
    tables = [
        "deposit_applications",
        "institutional_checkouts",
        "sub_leader_assignments",
        "storytime_attendance",
        "repeat_attendees",
        "program_registrations",
        "outreach_notification_logs",
        "caregiver_communications",
        "board_document_versions",
        "storytime_sessions",
        "shift_swap_notifications",
        "programs",
        "general_volunteer_hour_logs",
        "volunteer_skills",
        "volunteer_references",
        "volunteer_milestones",
        "volunteer_communications",
        "training_records",
        "skill_matches",
        "shift_swap_matches",
        "shift_swap_claims",
        "shift_signups",
        "reference_letters",
        "recognition_awards",
        "document_reviews",
        "compliance_document_links",
        "compliance_alerts",
        "background_checks",
        "availability_preferences",
        "appreciation_records",
        "volunteers",
        "volunteer_applications",
        "policy_enforcement_tracking",
        "document_review_cycles",
        "document_audit_logs",
        "outreach_deposits",
        "institutional_cards",
        "document_versions",
        "legal_documents",
        "caregiver_contacts",
    ]
    for table in tables:
        op.execute(sa.text(f"DROP TABLE IF EXISTS {table} CASCADE"))

    # Drop enum types created by this migration
    enum_names = [
        "agegroup", "communicationtype", "documenttype", "documentcategory",
        "documentstatus", "auditeventtype", "reviewfrequency", "reviewstatus",
        "enforcementaction", "volunteerapplicationstatus", "volunteerstatus",
        "volunteerrolecategory", "appreciationtype", "availabilitytype",
        "backgroundcheckstatus", "alertseverity", "alertstatus",
        "shiftsignupstatus", "shiftswapclaimstatus", "swapmatchstatus",
        "trainingstatus", "milestonetype", "hourlogstatus", "notificationtype",
        "storytimesessionstatus", "communicationtemplate",
        "repeatattendeestatus", "attendeetype",
    ]
    for name in enum_names:
        op.execute(sa.text(f"DROP TYPE IF EXISTS {name}"))
