"""Add signage control system with displays, content, scheduling, and approval workflows.

Revision ID: sg001
Revises:
Create Date: 2026-02-05 12:00:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "sg001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enums
    signage_display_type_enum = postgresql.ENUM(
        "wall_mounted",
        "kiosk",
        "digital_poster",
        "directory",
        "wayfinding",
        "information_booth",
        "event_board",
        name="signage_display_type",
    )
    signage_display_status_enum = postgresql.ENUM(
        "active", "inactive", "maintenance", "offline", name="signage_display_status"
    )
    signage_content_type_enum = postgresql.ENUM(
        "announcement",
        "promotion",
        "wayfinding",
        "schedule",
        "hours",
        "availability",
        "event",
        "emergency",
        "wait_times",
        "template_based",
        name="signage_content_type",
    )
    signage_approval_status_enum = postgresql.ENUM(
        "draft",
        "pending_review",
        "approved",
        "rejected",
        "scheduled",
        "active",
        "archived",
        name="signage_approval_status",
    )
    signage_schedule_type_enum = postgresql.ENUM(
        "one_time",
        "recurring_daily",
        "recurring_weekly",
        "recurring_monthly",
        "continuous",
        "event_based",
        name="signage_schedule_type",
    )

    signage_display_type_enum.create(op.get_bind(), checkfirst=True)
    signage_display_status_enum.create(op.get_bind(), checkfirst=True)
    signage_content_type_enum.create(op.get_bind(), checkfirst=True)
    signage_approval_status_enum.create(op.get_bind(), checkfirst=True)
    signage_schedule_type_enum.create(op.get_bind(), checkfirst=True)

    # Create signage_template table
    op.create_table(
        "signage_template",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("category", sa.String(100), nullable=True),
        sa.Column("html_template", sa.Text(), nullable=False),
        sa.Column("css_styles", sa.Text(), nullable=True),
        sa.Column("preview_image_url", sa.String(500), nullable=True),
        sa.Column("template_variables", postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column(
            "data_source_config", postgresql.JSON(astext_type=sa.Text()), nullable=True
        ),
        sa.Column("is_public", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_content table
    op.create_table(
        "signage_content",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("content_type", signage_content_type_enum, nullable=False),
        sa.Column("html_content", sa.Text(), nullable=True),
        sa.Column("css_styles", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(500), nullable=True),
        sa.Column("video_url", sa.String(500), nullable=True),
        sa.Column("template_id", sa.Integer(), nullable=True),
        sa.Column("template_variables_values", postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column("live_data_source", sa.String(100), nullable=True),
        sa.Column("live_data_refresh_seconds", sa.Integer(), nullable=False, server_default="60"),
        sa.Column("display_duration_seconds", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("transition_effect", sa.String(50), nullable=False, server_default="fade"),
        sa.Column("approval_status", signage_approval_status_enum, nullable=False),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column("reviewed_by_user_id", sa.Integer(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("branch_id", sa.Integer(), nullable=True),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["template_id"], ["signage_template.id"]),
        sa.ForeignKeyConstraint(["reviewed_by_user_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["branch_id"], ["branches.id"]),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_display table
    op.create_table(
        "signage_display",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("display_type", signage_display_type_enum, nullable=False),
        sa.Column("location_description", sa.String(500), nullable=False),
        sa.Column("location_lat", sa.Float(), nullable=True),
        sa.Column("location_lon", sa.Float(), nullable=True),
        sa.Column("status", signage_display_status_enum, nullable=False),
        sa.Column("width_pixels", sa.Integer(), nullable=False, server_default="1920"),
        sa.Column("height_pixels", sa.Integer(), nullable=False, server_default="1080"),
        sa.Column("rotation_degrees", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("brightness_level", sa.Integer(), nullable=False, server_default="100"),
        sa.Column("refresh_interval_seconds", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("device_identifier", sa.String(255), unique=True, nullable=True),
        sa.Column("mac_address", sa.String(17), unique=True, nullable=True),
        sa.Column("last_heartbeat", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_online", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("is_emergency_override_active", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("emergency_override_priority", sa.Integer(), nullable=False, server_default="1000"),
        sa.Column("default_content_id", sa.Integer(), nullable=True),
        sa.Column("branch_id", sa.Integer(), nullable=True),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["default_content_id"], ["signage_content.id"]),
        sa.ForeignKeyConstraint(["branch_id"], ["branches.id"]),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_content_display table (many-to-many)
    op.create_table(
        "signage_content_display",
        sa.Column("content_id", sa.Integer(), nullable=False),
        sa.Column("display_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["content_id"], ["signage_content.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["display_id"], ["signage_display.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("content_id", "display_id"),
    )

    # Create signage_display_branch table (many-to-many)
    op.create_table(
        "signage_display_branch",
        sa.Column("display_id", sa.Integer(), nullable=False),
        sa.Column("branch_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(["display_id"], ["signage_display.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["branch_id"], ["branches.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("display_id", "branch_id"),
    )

    # Create signage_schedule table
    op.create_table(
        "signage_schedule",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("display_id", sa.Integer(), nullable=False),
        sa.Column("content_id", sa.Integer(), nullable=False),
        sa.Column("schedule_type", signage_schedule_type_enum, nullable=False),
        sa.Column("start_datetime", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_datetime", sa.DateTime(timezone=True), nullable=True),
        sa.Column("start_time_of_day", sa.String(5), nullable=True),
        sa.Column("end_time_of_day", sa.String(5), nullable=True),
        sa.Column("recurrence_days", sa.String(50), nullable=True),
        sa.Column("recurrence_end_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("event_id", sa.Integer(), nullable=True),
        sa.Column("show_before_event_hours", sa.Integer(), nullable=False, server_default="24"),
        sa.Column("show_after_event_hours", sa.Integer(), nullable=False, server_default="2"),
        sa.Column("display_priority", sa.Integer(), nullable=False, server_default="100"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("is_override", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["display_id"], ["signage_display.id"]),
        sa.ForeignKeyConstraint(["content_id"], ["signage_content.id"]),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"]),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_emergency_message table
    op.create_table(
        "signage_emergency_message",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("display_id", sa.Integer(), nullable=True),
        sa.Column("message_title", sa.String(255), nullable=False),
        sa.Column("message_content", sa.Text(), nullable=False),
        sa.Column("message_type", sa.String(50), nullable=False, server_default="warning"),
        sa.Column("background_color", sa.String(7), nullable=False, server_default="#FF0000"),
        sa.Column("text_color", sa.String(7), nullable=False, server_default="#FFFFFF"),
        sa.Column("flash_enabled", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("flash_rate_ms", sa.Integer(), nullable=False, server_default="500"),
        sa.Column("sound_alert_enabled", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("activated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("deactivated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("applies_to_all_displays", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["display_id"], ["signage_display.id"]),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_analytics table
    op.create_table(
        "signage_analytics",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("display_id", sa.Integer(), nullable=True),
        sa.Column("content_id", sa.Integer(), nullable=True),
        sa.Column("view_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_display_time_seconds", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("interaction_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("event_type", sa.String(50), nullable=False),
        sa.Column("event_data", postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column("recorded_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("date", sa.String(10), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["display_id"], ["signage_display.id"]),
        sa.ForeignKeyConstraint(["content_id"], ["signage_content.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_event_promotion table
    op.create_table(
        "signage_event_promotion",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("auto_create_content", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("content_id", sa.Integer(), nullable=True),
        sa.Column("start_showing_hours_before", sa.Integer(), nullable=False, server_default="24"),
        sa.Column("stop_showing_hours_after", sa.Integer(), nullable=False, server_default="2"),
        sa.Column("display_title_format", sa.String(255), nullable=True),
        sa.Column("display_template_id", sa.Integer(), nullable=True),
        sa.Column("target_display_types", sa.String(500), nullable=True),
        sa.Column("target_branches", sa.String(500), nullable=True),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"]),
        sa.ForeignKeyConstraint(["content_id"], ["signage_content.id"]),
        sa.ForeignKeyConstraint(["display_template_id"], ["signage_template.id"]),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_branch_content table
    op.create_table(
        "signage_branch_content",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("branch_id", sa.Integer(), nullable=False),
        sa.Column("content_id", sa.Integer(), nullable=False),
        sa.Column("is_branch_primary", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("display_priority", sa.Integer(), nullable=False, server_default="100"),
        sa.Column("visibility_scope", sa.String(50), nullable=False, server_default="branch_only"),
        sa.Column("operating_hours_start", sa.String(5), nullable=True),
        sa.Column("operating_hours_end", sa.String(5), nullable=True),
        sa.Column("show_on_weekends", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["branch_id"], ["branches.id"]),
        sa.ForeignKeyConstraint(["content_id"], ["signage_content.id"]),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create signage_wayfinder_node table
    op.create_table(
        "signage_wayfinder_node",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("display_id", sa.Integer(), nullable=True),
        sa.Column("location_name", sa.String(255), nullable=False),
        sa.Column("location_type", sa.String(100), nullable=True),
        sa.Column("floor_number", sa.Integer(), nullable=True),
        sa.Column("coordinates_x", sa.Float(), nullable=True),
        sa.Column("coordinates_y", sa.Float(), nullable=True),
        sa.Column("connected_nodes", sa.String(500), nullable=True),
        sa.Column("directions_text", sa.Text(), nullable=True),
        sa.Column("icon_url", sa.String(500), nullable=True),
        sa.Column("services_available", sa.String(500), nullable=True),
        sa.Column("staff_info", postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column("room_info", postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("created_by_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(["display_id"], ["signage_display.id"]),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create indexes for improved query performance
    op.create_index("ix_signage_display_status", "signage_display", ["status"])
    op.create_index("ix_signage_display_branch_id", "signage_display", ["branch_id"])
    op.create_index("ix_signage_display_is_online", "signage_display", ["is_online"])
    op.create_index(
        "ix_signage_content_approval_status",
        "signage_content",
        ["approval_status"],
    )
    op.create_index("ix_signage_content_branch_id", "signage_content", ["branch_id"])
    op.create_index("ix_signage_content_created_by", "signage_content", ["created_by_user_id"])
    op.create_index("ix_signage_schedule_display_id", "signage_schedule", ["display_id"])
    op.create_index("ix_signage_schedule_content_id", "signage_schedule", ["content_id"])
    op.create_index("ix_signage_schedule_is_active", "signage_schedule", ["is_active"])
    op.create_index(
        "ix_signage_analytics_display_id", "signage_analytics", ["display_id"]
    )
    op.create_index("ix_signage_analytics_content_id", "signage_analytics", ["content_id"])
    op.create_index("ix_signage_analytics_date", "signage_analytics", ["date"])
    op.create_index(
        "ix_signage_emergency_is_active",
        "signage_emergency_message",
        ["is_active"],
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index("ix_signage_emergency_is_active")
    op.drop_index("ix_signage_analytics_date")
    op.drop_index("ix_signage_analytics_content_id")
    op.drop_index("ix_signage_analytics_display_id")
    op.drop_index("ix_signage_schedule_is_active")
    op.drop_index("ix_signage_schedule_content_id")
    op.drop_index("ix_signage_schedule_display_id")
    op.drop_index("ix_signage_content_created_by")
    op.drop_index("ix_signage_content_branch_id")
    op.drop_index("ix_signage_content_approval_status")
    op.drop_index("ix_signage_display_is_online")
    op.drop_index("ix_signage_display_branch_id")
    op.drop_index("ix_signage_display_status")

    # Drop tables
    op.drop_table("signage_wayfinder_node")
    op.drop_table("signage_branch_content")
    op.drop_table("signage_event_promotion")
    op.drop_table("signage_analytics")
    op.drop_table("signage_emergency_message")
    op.drop_table("signage_schedule")
    op.drop_table("signage_display_branch")
    op.drop_table("signage_content_display")
    op.drop_table("signage_display")
    op.drop_table("signage_content")
    op.drop_table("signage_template")

    # Drop enums
    op.execute("DROP TYPE IF EXISTS signage_schedule_type")
    op.execute("DROP TYPE IF EXISTS signage_approval_status")
    op.execute("DROP TYPE IF EXISTS signage_content_type")
    op.execute("DROP TYPE IF EXISTS signage_display_status")
    op.execute("DROP TYPE IF EXISTS signage_display_type")
