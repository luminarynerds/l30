"""
Literacy Program Partner Organization and Coordination Models.

This module provides:
- Partner organization profiles and relationships
- Program coordination with partners
- Learner referral tracking
- Inter-program learner data sharing
"""

from enum import Enum
from datetime import datetime, date

from sqlalchemy import (
    Boolean, Column, Date, DateTime, Enum as SQLEnum, ForeignKey,
    Integer, String, Text, Index
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class PartnerType(str, Enum):
    """Type of partner organization"""
    SCHOOL = "school"
    SCHOOL_DISTRICT = "school_district"
    SOCIAL_SERVICE = "social_service"
    COMMUNITY_CENTER = "community_center"
    CORPORATE = "corporate"
    NONPROFIT = "nonprofit"
    GOVERNMENT_AGENCY = "government_agency"
    COMMUNITY_COLLEGE = "community_college"
    ADULT_EDUCATION_PROGRAM = "adult_education_program"
    ESL_PROGRAM = "esl_program"
    GED_PROGRAM = "ged_program"
    JOB_TRAINING = "job_training"


class PartnershipType(str, Enum):
    """Type of partnership with organization"""
    REFERRAL = "referral"  # Refer learners to/from partner
    CO_INSTRUCTION = "co_instruction"  # Joint teaching
    FACILITY_SHARE = "facility_share"  # Share physical space
    RESOURCE_SHARE = "resource_share"  # Share materials/resources
    VOLUNTEER_RECRUITMENT = "volunteer_recruitment"  # Partner recruits tutors
    GED_PATHWAY = "ged_pathway"  # GED preparation coordination
    FAMILY_LITERACY = "family_literacy"  # Family-focused programs
    EMPLOYER_PROGRAM = "employer_program"  # Workplace literacy


class ReferralStatus(str, Enum):
    """Status of learner referral"""
    REFERRED = "referred"  # Referral made
    ACCEPTED = "accepted"  # Partner accepted learner
    ENROLLED = "enrolled"  # Learner enrolled in partner program
    COMPLETED = "completed"  # Learner completed at partner
    UNSUCCESSFUL = "unsuccessful"  # Referral didn't result in enrollment
    WITHDRAWN = "withdrawn"  # Learner withdrew


class PartnerOrganization(Base, TimestampMixin):
    """
    Partner organization profile for literacy program coordination.

    Tracks organizations that collaborate with the library's
    literacy program through referrals, resource sharing, or joint
    programming.
    """
    __tablename__ = "literacy_partner_organizations"

    id = Column(Integer, primary_key=True, index=True)

    # ==================== ORGANIZATION INFORMATION ====================
    organization_name = Column(String(255), nullable=False, unique=True, index=True)
    organization_type = Column(
        SQLEnum(PartnerType, name="partner_type_enum", native_enum=False),
        nullable=False,
        index=True
    )
    description = Column(Text, nullable=True)

    # ==================== CONTACT INFORMATION ====================
    contact_person_name = Column(String(255), nullable=True)
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(20), nullable=True)
    website = Column(String(500), nullable=True)

    # ==================== ADDRESS ====================
    address_line1 = Column(String(100), nullable=True)
    address_line2 = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(2), nullable=True)
    zip_code = Column(String(10), nullable=True)

    # ==================== PARTNERSHIP DETAILS ====================
    partnership_types = Column(Text, nullable=True)  # JSON array or comma-separated
    partnership_start_date = Column(Date, nullable=True)
    partnership_end_date = Column(Date, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False, index=True)

    # ==================== COMMUNICATION ====================
    contact_frequency = Column(String(50), nullable=True)  # "weekly", "monthly", "quarterly", etc.
    last_contact_date = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

    # ==================== RELATIONSHIPS ====================
    program_links = relationship(
        "LiteracyPartnershipProgramLink",
        back_populates="partner",
        cascade="all, delete-orphan"
    )
    referrals = relationship(
        "LiteracyLearnerReferral",
        back_populates="partner",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("idx_literacy_partner_active", is_active),
    )


class LiteracyPartnershipProgramLink(Base, TimestampMixin):
    """
    Link between library literacy program and partner organization program.

    Records coordination between specific programs at the library
    and the partner organization with coordination details.
    """
    __tablename__ = "literacy_partnership_program_links"

    id = Column(Integer, primary_key=True, index=True)
    partner_id = Column(Integer, ForeignKey("literacy_partner_organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    program_id = Column(Integer, ForeignKey("programs.id", ondelete="CASCADE"), nullable=False, index=True)

    # ==================== PROGRAM COORDINATION ====================
    partnership_type = Column(
        SQLEnum(PartnershipType, name="partnership_type_enum", native_enum=False),
        nullable=False
    )
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)

    # ==================== COORDINATION DETAILS ====================
    contact_frequency = Column(String(50), nullable=True)  # How often they coordinate
    data_sharing_allowed = Column(Boolean, default=False)
    data_sharing_type = Column(String(255), nullable=True)  # What data can be shared
    shared_resources = Column(Text, nullable=True)  # JSON list of shared resources

    # ==================== STATUS ====================
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)

    # ==================== RELATIONSHIPS ====================
    partner = relationship("PartnerOrganization", back_populates="program_links")
    program = relationship("Program", backref="literacy_partnership_links")
    learner_enrollments = relationship(
        "LiteracyLearnerReferral",
        back_populates="program_link"
    )

    __table_args__ = (
        Index("idx_literacy_program_link_partner_program", partner_id, program_id),
    )


class LiteracyLearnerReferral(Base, TimestampMixin):
    """
    Learner referral to/from partner organization.

    Tracks when learners are referred to partner programs
    (e.g., GED preparation, ESL) with status and outcomes.
    """
    __tablename__ = "literacy_learner_referrals"

    id = Column(Integer, primary_key=True, index=True)
    learner_id = Column(Integer, ForeignKey("literacy_learners.id", ondelete="CASCADE"), nullable=False, index=True)
    partner_id = Column(Integer, ForeignKey("literacy_partner_organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    program_link_id = Column(Integer, ForeignKey("literacy_partnership_program_links.id", ondelete="SET NULL"), nullable=True)
    referred_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # ==================== REFERRAL INFORMATION ====================
    referral_date = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    referral_reason = Column(Text, nullable=False)
    status = Column(
        SQLEnum(ReferralStatus, name="referral_status_enum", native_enum=False),
        default=ReferralStatus.REFERRED,
        nullable=False,
        index=True
    )

    # ==================== TRACKING ====================
    enrollment_date = Column(DateTime(timezone=True), nullable=True)
    completion_date = Column(DateTime(timezone=True), nullable=True)
    partner_confirmation_received = Column(Boolean, default=False)

    # ==================== OUTCOMES ====================
    learner_completed_partner_program = Column(Boolean, default=False)
    ged_passed = Column(Boolean, nullable=True)
    partner_notes = Column(Text, nullable=True)
    learner_feedback = Column(Text, nullable=True)

    # ==================== FOLLOW_UP ====================
    follow_up_date = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

    # ==================== RELATIONSHIPS ====================
    learner = relationship("LiteracyLearner", back_populates="referrals")
    partner = relationship("PartnerOrganization", back_populates="referrals")
    program_link = relationship("LiteracyPartnershipProgramLink", back_populates="learner_enrollments")
    referred_by_user = relationship("User", backref="literacy_referrals_created")

    __table_args__ = (
        Index("idx_literacy_referral_learner_partner", learner_id, partner_id),
        Index("idx_literacy_referral_status", status),
    )
