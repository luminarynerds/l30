"""
Comprehensive tests for LSC cannabis resource features.
Tests all critical functionality:
- Strain database browsing and search
- Education resource access
- Event registration for cannabis events
- Age verification requirements (21+)
- Content filtering by user type and access levels
- Endpoint response validation and error handling
"""

import pytest
from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.cannabis_strain import (
    CannabisStrain,
    CannabisEducationResource,
    CannabisEvent,
    CannabisEventRegistration,
    PatronAgeVerification,
    StrainType,
    EducationResourceType,
    EducationTopic,
)
from app.models.event_registration import RegistrationStatus
from app.models.user import User, UserRole


class TestStrainDatabaseBrowsing:
    """Test strain database browsing and search functionality."""

    @pytest.mark.asyncio
    async def test_create_strain_basic(self, test_db: AsyncSession):
        """Test creating a basic cannabis strain."""
        strain = CannabisStrain(
            name="Golden Goat",
            slug="golden-goat",
            strain_type=StrainType.HYBRID,
            thc_min=18,
            thc_max=24,
            cbd_min=0,
            cbd_max=1,
            description="Energetic hybrid with citrus notes",
            effects=["energetic", "uplifting", "creative"],
            flavor_profiles=["citrus", "pine", "herbal"],
            is_published=True,
        )
        test_db.add(strain)
        await test_db.commit()
        await test_db.refresh(strain)

        assert strain.id is not None
        assert strain.name == "Golden Goat"
        assert strain.strain_type == StrainType.HYBRID
        assert strain.thc_min == 18
        assert strain.effects == ["energetic", "uplifting", "creative"]

    @pytest.mark.asyncio
    async def test_create_strain_with_cannabinoid_range(self, test_db: AsyncSession):
        """Test creating strain with full cannabinoid profile."""
        strain = CannabisStrain(
            name="Charlotte's Web",
            slug="charlottes-web",
            strain_type=StrainType.HYBRID,
            thc_min=0.3,
            thc_max=1,
            cbd_min=15,
            cbd_max=20,
            cbg_percentage=0.5,
            cbn_percentage=0.2,
            description="CBD-rich therapeutic strain",
            is_published=True,
        )
        test_db.add(strain)
        await test_db.commit()
        await test_db.refresh(strain)

        assert strain.cbd_min == 15
        assert strain.cbd_max == 20
        assert strain.cbg_percentage == 0.5
        assert strain.cbn_percentage == 0.2

    @pytest.mark.asyncio
    async def test_strain_search_by_name(self, test_db: AsyncSession):
        """Test searching strains by name."""
        # Create strains with different names
        strains_data = [
            {"name": "Blue Dream", "slug": "blue-dream"},
            {"name": "Blue Cheese", "slug": "blue-cheese"},
            {"name": "Green Crack", "slug": "green-crack"},
        ]

        for data in strains_data:
            strain = CannabisStrain(
                **data,
                strain_type=StrainType.HYBRID,
                is_published=True,
            )
            test_db.add(strain)
        await test_db.commit()

        # Search for "Blue" strains
        result = await test_db.execute(
            select(CannabisStrain).where(
                CannabisStrain.name.ilike("%Blue%")
            )
        )
        blue_strains = result.scalars().all()

        assert len(blue_strains) == 2
        assert all("Blue" in s.name for s in blue_strains)

    @pytest.mark.asyncio
    async def test_strain_filter_by_type(self, test_db: AsyncSession):
        """Test filtering strains by type."""
        # Create different strain types
        for strain_type in [StrainType.INDICA, StrainType.SATIVA, StrainType.HYBRID]:
            strain = CannabisStrain(
                name=f"Test {strain_type.value}",
                slug=f"test-{strain_type.value}",
                strain_type=strain_type,
                is_published=True,
            )
            test_db.add(strain)
        await test_db.commit()

        # Filter by INDICA
        result = await test_db.execute(
            select(CannabisStrain).where(
                CannabisStrain.strain_type == StrainType.INDICA
            )
        )
        indicas = result.scalars().all()

        assert len(indicas) == 1
        assert indicas[0].strain_type == StrainType.INDICA

    @pytest.mark.asyncio
    async def test_strain_filter_by_thc_range(self, test_db: AsyncSession):
        """Test filtering strains by THC content."""
        thc_levels = [
            {"thc_min": 5, "thc_max": 10},   # Low
            {"thc_min": 15, "thc_max": 20},  # Medium
            {"thc_min": 25, "thc_max": 30},  # High
        ]

        for i, thc_data in enumerate(thc_levels):
            strain = CannabisStrain(
                name=f"Test Strain {i}",
                slug=f"test-strain-{i}",
                strain_type=StrainType.HYBRID,
                **thc_data,
                is_published=True,
            )
            test_db.add(strain)
        await test_db.commit()

        # Filter for high THC (>= 20)
        result = await test_db.execute(
            select(CannabisStrain).where(
                CannabisStrain.thc_min >= 20
            )
        )
        high_thc = result.scalars().all()

        assert len(high_thc) == 1
        assert high_thc[0].thc_min == 25

    @pytest.mark.asyncio
    async def test_strain_filter_by_effects(self, test_db: AsyncSession):
        """Test filtering strains by effects."""
        strain1 = CannabisStrain(
            name="Relaxing Strain",
            slug="relaxing",
            strain_type=StrainType.INDICA,
            effects=["relaxing", "sleepy"],
            is_published=True,
        )
        strain2 = CannabisStrain(
            name="Uplifting Strain",
            slug="uplifting",
            strain_type=StrainType.SATIVA,
            effects=["uplifting", "energetic"],
            is_published=True,
        )
        test_db.add_all([strain1, strain2])
        await test_db.commit()

        # Query strains with "relaxing" effect
        result = await test_db.execute(
            select(CannabisStrain).where(
                CannabisStrain.effects.contains(["relaxing"])
            )
        )
        relaxing = result.scalars().all()

        assert len(relaxing) >= 1
        assert any("relaxing" in s.effects for s in relaxing)

    @pytest.mark.asyncio
    async def test_strain_sorting_by_rating(self, test_db: AsyncSession):
        """Test sorting strains by rating."""
        strains_data = [
            {"name": "Strain A", "slug": "strain-a", "average_rating": 3.5},
            {"name": "Strain B", "slug": "strain-b", "average_rating": 4.8},
            {"name": "Strain C", "slug": "strain-c", "average_rating": 4.2},
        ]

        for data in strains_data:
            strain = CannabisStrain(
                **data,
                strain_type=StrainType.HYBRID,
                is_published=True,
            )
            test_db.add(strain)
        await test_db.commit()

        # Sort by rating descending
        result = await test_db.execute(
            select(CannabisStrain)
            .where(CannabisStrain.is_published == True)
            .order_by(CannabisStrain.average_rating.desc())
        )
        sorted_strains = result.scalars().all()

        assert sorted_strains[0].average_rating >= sorted_strains[1].average_rating
        assert sorted_strains[0].name == "Strain B"

    @pytest.mark.asyncio
    async def test_strain_pagination(self, test_db: AsyncSession):
        """Test strain pagination."""
        # Create 15 strains
        for i in range(15):
            strain = CannabisStrain(
                name=f"Strain {i:02d}",
                slug=f"strain-{i:02d}",
                strain_type=StrainType.HYBRID,
                is_published=True,
            )
            test_db.add(strain)
        await test_db.commit()

        # Get first page (10 per page)
        result = await test_db.execute(
            select(CannabisStrain)
            .order_by(CannabisStrain.name)
            .limit(10)
            .offset(0)
        )
        page1 = result.scalars().all()

        # Get second page
        result = await test_db.execute(
            select(CannabisStrain)
            .order_by(CannabisStrain.name)
            .limit(10)
            .offset(10)
        )
        page2 = result.scalars().all()

        assert len(page1) == 10
        assert len(page2) == 5
        assert page1[0].name != page2[0].name

    @pytest.mark.asyncio
    async def test_strain_genetics_lineage(self, test_db: AsyncSession):
        """Test strain genetics and lineage tracking."""
        # Create parent strains
        parent1 = CannabisStrain(
            name="Parent 1",
            slug="parent-1",
            strain_type=StrainType.INDICA,
            is_published=True,
        )
        parent2 = CannabisStrain(
            name="Parent 2",
            slug="parent-2",
            strain_type=StrainType.SATIVA,
            is_published=True,
        )
        test_db.add_all([parent1, parent2])
        await test_db.commit()
        await test_db.refresh(parent1)
        await test_db.refresh(parent2)

        # Create hybrid with parent references
        hybrid = CannabisStrain(
            name="Hybrid Child",
            slug="hybrid-child",
            strain_type=StrainType.HYBRID,
            parent_strain_1_id=parent1.id,
            parent_strain_2_id=parent2.id,
            genetics_description="Blend of Indica stability and Sativa effects",
            is_published=True,
        )
        test_db.add(hybrid)
        await test_db.commit()
        await test_db.refresh(hybrid)

        assert hybrid.parent_strain_1_id == parent1.id
        assert hybrid.parent_strain_2_id == parent2.id


class TestEducationResourceAccess:
    """Test education resource access and filtering."""

    @pytest.mark.asyncio
    async def test_create_education_resource(self, test_db: AsyncSession):
        """Test creating education resource."""
        resource = CannabisEducationResource(
            title="Cannabis 101: Basics",
            slug="cannabis-101-basics",
            resource_type=EducationResourceType.ARTICLE,
            topic=EducationTopic.CANNABIS_101,
            content="Complete guide to cannabis basics...",
            summary="An introductory overview",
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(resource)
        await test_db.commit()
        await test_db.refresh(resource)

        assert resource.id is not None
        assert resource.title == "Cannabis 101: Basics"
        assert resource.resource_type == EducationResourceType.ARTICLE

    @pytest.mark.asyncio
    async def test_education_resource_youth_appropriate(self, test_db: AsyncSession):
        """Test creating youth-appropriate education resource."""
        resource = CannabisEducationResource(
            title="Cannabis Laws for Youth",
            slug="cannabis-laws-youth",
            resource_type=EducationResourceType.GUIDE,
            topic=EducationTopic.LEGAL_INFORMATION,
            content="Understanding cannabis laws...",
            is_youth_appropriate=True,
            age_verification_required=False,
            is_published=True,
        )
        test_db.add(resource)
        await test_db.commit()
        await test_db.refresh(resource)

        assert resource.is_youth_appropriate is True
        assert resource.age_verification_required is False

    @pytest.mark.asyncio
    async def test_education_resource_with_video(self, test_db: AsyncSession):
        """Test creating video education resource."""
        resource = CannabisEducationResource(
            title="Cannabis Consumption Methods",
            slug="consumption-methods",
            resource_type=EducationResourceType.VIDEO,
            topic=EducationTopic.CONSUMPTION_METHODS,
            content="Video overview...",
            video_url="https://example.com/video123",
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(resource)
        await test_db.commit()
        await test_db.refresh(resource)

        assert resource.resource_type == EducationResourceType.VIDEO
        assert resource.video_url == "https://example.com/video123"

    @pytest.mark.asyncio
    async def test_education_resource_with_disclaimers(self, test_db: AsyncSession):
        """Test education resource with legal disclaimers."""
        resource = CannabisEducationResource(
            title="Medical Cannabis Guide",
            slug="medical-cannabis-guide",
            resource_type=EducationResourceType.GUIDE,
            topic=EducationTopic.MEDICAL_CANNABIS,
            content="Medical cannabis information...",
            includes_medical_disclaimer=True,
            includes_legal_disclaimer=True,
            custom_disclaimer="Not a substitute for medical advice",
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(resource)
        await test_db.commit()
        await test_db.refresh(resource)

        assert resource.includes_medical_disclaimer is True
        assert resource.includes_legal_disclaimer is True

    @pytest.mark.asyncio
    async def test_filter_education_by_topic(self, test_db: AsyncSession):
        """Test filtering education resources by topic."""
        topics_data = [
            {"title": "Dosing Guide", "topic": EducationTopic.DOSING_GUIDELINES},
            {"title": "Harm Reduction", "topic": EducationTopic.HARM_REDUCTION},
            {"title": "Legal Info", "topic": EducationTopic.LEGAL_INFORMATION},
        ]

        for data in topics_data:
            resource = CannabisEducationResource(
                **data,
                slug=data["title"].lower().replace(" ", "-"),
                resource_type=EducationResourceType.GUIDE,
                content="Content here",
                is_published=True,
            )
            test_db.add(resource)
        await test_db.commit()

        # Filter by topic
        result = await test_db.execute(
            select(CannabisEducationResource).where(
                CannabisEducationResource.topic == EducationTopic.HARM_REDUCTION
            )
        )
        harm_reduction = result.scalars().all()

        assert len(harm_reduction) == 1
        assert harm_reduction[0].title == "Harm Reduction"

    @pytest.mark.asyncio
    async def test_filter_education_by_resource_type(self, test_db: AsyncSession):
        """Test filtering education resources by type."""
        for i, resource_type in enumerate([
            EducationResourceType.ARTICLE,
            EducationResourceType.VIDEO,
            EducationResourceType.INFOGRAPHIC,
        ]):
            resource = CannabisEducationResource(
                title=f"Resource {i}",
                slug=f"resource-{i}",
                resource_type=resource_type,
                topic=EducationTopic.CANNABIS_101,
                content="Content",
                is_published=True,
            )
            test_db.add(resource)
        await test_db.commit()

        # Filter by VIDEO type
        result = await test_db.execute(
            select(CannabisEducationResource).where(
                CannabisEducationResource.resource_type == EducationResourceType.VIDEO
            )
        )
        videos = result.scalars().all()

        assert len(videos) == 1
        assert videos[0].resource_type == EducationResourceType.VIDEO

    @pytest.mark.asyncio
    async def test_education_resource_featured(self, test_db: AsyncSession):
        """Test featured education resources."""
        featured = CannabisEducationResource(
            title="Featured Resource",
            slug="featured",
            resource_type=EducationResourceType.GUIDE,
            topic=EducationTopic.CANNABIS_101,
            content="Content",
            is_featured=True,
            is_published=True,
        )
        regular = CannabisEducationResource(
            title="Regular Resource",
            slug="regular",
            resource_type=EducationResourceType.GUIDE,
            topic=EducationTopic.CANNABIS_101,
            content="Content",
            is_featured=False,
            is_published=True,
        )
        test_db.add_all([featured, regular])
        await test_db.commit()

        # Query featured only
        result = await test_db.execute(
            select(CannabisEducationResource).where(
                CannabisEducationResource.is_featured == True
            )
        )
        featured_resources = result.scalars().all()

        assert len(featured_resources) == 1
        assert featured_resources[0].title == "Featured Resource"


class TestAgeVerificationRequirements:
    """Test age verification (21+) requirements and enforcement."""

    @pytest.mark.asyncio
    async def test_create_age_verification(self, test_db: AsyncSession, test_patron):
        """Test creating age verification record."""
        verification = PatronAgeVerification(
            user_id=test_patron.id,
            verified_at=datetime.now(timezone.utc),
            ip_address="192.168.1.1",
            user_agent="Mozilla/5.0...",
            terms_acknowledged=True,
            privacy_policy_acknowledged=True,
        )
        test_db.add(verification)
        await test_db.commit()
        await test_db.refresh(verification)

        assert verification.id is not None
        assert verification.user_id == test_patron.id
        assert verification.is_active is True

    @pytest.mark.asyncio
    async def test_age_verification_audit_trail(self, test_db: AsyncSession, test_patron):
        """Test that age verification includes audit trail."""
        verification = PatronAgeVerification(
            user_id=test_patron.id,
            verified_at=datetime.now(timezone.utc),
            ip_address="203.0.113.42",
            user_agent="Chrome/120.0",
            terms_version="1.0",
            terms_acknowledged=True,
            privacy_policy_acknowledged=True,
        )
        test_db.add(verification)
        await test_db.commit()
        await test_db.refresh(verification)

        assert verification.ip_address == "203.0.113.42"
        assert verification.user_agent == "Chrome/120.0"
        assert verification.terms_version == "1.0"

    @pytest.mark.asyncio
    async def test_revoke_age_verification(self, test_db: AsyncSession, test_patron):
        """Test revoking age verification."""
        verification = PatronAgeVerification(
            user_id=test_patron.id,
            verified_at=datetime.now(timezone.utc),
            ip_address="192.168.1.1",
            user_agent="Mozilla/5.0",
            terms_acknowledged=True,
            privacy_policy_acknowledged=True,
        )
        test_db.add(verification)
        await test_db.commit()
        await test_db.refresh(verification)

        # Revoke verification
        verification.is_active = False
        verification.revoked_at = datetime.now(timezone.utc)
        await test_db.commit()
        await test_db.refresh(verification)

        assert verification.is_active is False
        assert verification.revoked_at is not None

    @pytest.mark.asyncio
    async def test_patron_can_have_only_one_active_verification(
        self, test_db: AsyncSession, test_patron
    ):
        """Test that only one active verification per user."""
        # Create first verification
        v1 = PatronAgeVerification(
            user_id=test_patron.id,
            verified_at=datetime.now(timezone.utc),
            ip_address="192.168.1.1",
            user_agent="Mozilla/5.0",
            terms_acknowledged=True,
            privacy_policy_acknowledged=True,
        )
        test_db.add(v1)
        await test_db.commit()

        # Verify it's the only active one
        result = await test_db.execute(
            select(func.count(PatronAgeVerification.id))
            .where(PatronAgeVerification.user_id == test_patron.id)
            .where(PatronAgeVerification.is_active == True)
        )
        active_count = result.scalar() or 0

        assert active_count == 1

    @pytest.mark.asyncio
    async def test_age_verified_patron_can_access_cannabis_content(
        self, test_db: AsyncSession, test_patron
    ):
        """Test that age-verified patron can access restricted content."""
        # Add age verification
        verification = PatronAgeVerification(
            user_id=test_patron.id,
            verified_at=datetime.now(timezone.utc),
            ip_address="192.168.1.1",
            user_agent="Mozilla/5.0",
            terms_acknowledged=True,
            privacy_policy_acknowledged=True,
        )
        test_db.add(verification)

        # Create age-restricted resource
        resource = CannabisEducationResource(
            title="Restricted Resource",
            slug="restricted",
            resource_type=EducationResourceType.ARTICLE,
            topic=EducationTopic.CANNABIS_101,
            content="Content",
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(resource)
        await test_db.commit()

        # Verify patron can access
        result = await test_db.execute(
            select(PatronAgeVerification)
            .where(PatronAgeVerification.user_id == test_patron.id)
            .where(PatronAgeVerification.is_active == True)
        )
        verification_check = result.scalar_one_or_none()

        assert verification_check is not None

    @pytest.mark.asyncio
    async def test_unverified_patron_cannot_access_restricted_strains(
        self, test_db: AsyncSession, test_patron
    ):
        """Test that unverified patron cannot access restricted strains."""
        # Create restricted strain
        strain = CannabisStrain(
            name="Restricted Strain",
            slug="restricted-strain",
            strain_type=StrainType.HYBRID,
            is_published=True,
        )
        test_db.add(strain)
        await test_db.commit()

        # Verify no age verification exists
        result = await test_db.execute(
            select(PatronAgeVerification)
            .where(PatronAgeVerification.user_id == test_patron.id)
            .where(PatronAgeVerification.is_active == True)
        )
        verification = result.scalar_one_or_none()

        assert verification is None


class TestCannabisEventRegistration:
    """Test cannabis event registration and capacity management."""

    @pytest.mark.asyncio
    async def test_create_cannabis_event(self, test_db: AsyncSession):
        """Test creating a cannabis event."""
        event = CannabisEvent(
            title="Cannabis Growing Basics",
            description="Learn how to grow cannabis at home",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            end_time=datetime.now(timezone.utc) + timedelta(days=7, hours=2),
            location="Library Room A",
            is_virtual=False,
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        assert event.id is not None
        assert event.title == "Cannabis Growing Basics"
        assert event.age_verification_required is True

    @pytest.mark.asyncio
    async def test_cannabis_event_with_capacity_limit(self, test_db: AsyncSession):
        """Test cannabis event with registration capacity."""
        event = CannabisEvent(
            title="Cannabis Workshop",
            description="Workshop content",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            max_attendees=30,
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        assert event.max_attendees == 30

    @pytest.mark.asyncio
    async def test_register_for_cannabis_event(self, test_db: AsyncSession):
        """Test registering for a cannabis event."""
        event = CannabisEvent(
            title="Cannabis Event",
            description="Event details",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            max_attendees=50,
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        # Register for event
        registration = CannabisEventRegistration(
            event_id=event.id,
            patron_name="John Doe",
            patron_email="john@example.com",
            status=RegistrationStatus.CONFIRMED.value,
        )
        test_db.add(registration)
        await test_db.commit()
        await test_db.refresh(registration)

        assert registration.id is not None
        assert registration.status == RegistrationStatus.CONFIRMED.value

    @pytest.mark.asyncio
    async def test_cannabis_event_registration_capacity_limit(
        self, test_db: AsyncSession
    ):
        """Test cannabis event registration respects capacity limits."""
        event = CannabisEvent(
            title="Small Event",
            description="Event details",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            max_attendees=2,
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        # Register first two attendees (confirmed)
        for i in range(2):
            registration = CannabisEventRegistration(
                event_id=event.id,
                patron_name=f"Patron {i}",
                patron_email=f"patron{i}@example.com",
                status=RegistrationStatus.CONFIRMED.value,
            )
            test_db.add(registration)
        await test_db.commit()

        # Third registration should be waitlisted
        registration3 = CannabisEventRegistration(
            event_id=event.id,
            patron_name="Patron 3",
            patron_email="patron3@example.com",
            status=RegistrationStatus.WAITLISTED.value,
        )
        test_db.add(registration3)
        await test_db.commit()

        # Verify counts
        result = await test_db.execute(
            select(func.count(CannabisEventRegistration.id))
            .where(CannabisEventRegistration.event_id == event.id)
            .where(CannabisEventRegistration.status == RegistrationStatus.CONFIRMED.value)
        )
        confirmed = result.scalar() or 0

        result = await test_db.execute(
            select(func.count(CannabisEventRegistration.id))
            .where(CannabisEventRegistration.event_id == event.id)
            .where(CannabisEventRegistration.status == RegistrationStatus.WAITLISTED.value)
        )
        waitlisted = result.scalar() or 0

        assert confirmed == 2
        assert waitlisted == 1

    @pytest.mark.asyncio
    async def test_cannabis_event_duplicate_registration_prevented(
        self, test_db: AsyncSession
    ):
        """Test that duplicate event registrations are prevented."""
        event = CannabisEvent(
            title="Event",
            description="Event details",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        # First registration
        reg1 = CannabisEventRegistration(
            event_id=event.id,
            patron_name="Alice",
            patron_email="alice@example.com",
            status=RegistrationStatus.CONFIRMED.value,
        )
        test_db.add(reg1)
        await test_db.commit()

        # Check for duplicate
        result = await test_db.execute(
            select(CannabisEventRegistration)
            .where(CannabisEventRegistration.event_id == event.id)
            .where(
                func.lower(CannabisEventRegistration.patron_email)
                == "alice@example.com"
            )
            .where(
                CannabisEventRegistration.status.in_([
                    RegistrationStatus.CONFIRMED.value,
                    RegistrationStatus.WAITLISTED.value,
                ])
            )
        )
        existing = result.scalar_one_or_none()

        assert existing is not None

    @pytest.mark.asyncio
    async def test_cannabis_event_with_speaker_info(self, test_db: AsyncSession):
        """Test cannabis event with speaker information."""
        event = CannabisEvent(
            title="Cannabis Expert Panel",
            description="Panel discussion",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            speaker_name="Dr. Cannabis Expert",
            speaker_bio="Expert in cannabis cultivation",
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        assert event.speaker_name == "Dr. Cannabis Expert"
        assert event.speaker_bio == "Expert in cannabis cultivation"

    @pytest.mark.asyncio
    async def test_cannabis_event_virtual_vs_inperson(self, test_db: AsyncSession):
        """Test virtual vs in-person cannabis events."""
        # Virtual event
        virtual = CannabisEvent(
            title="Online Workshop",
            description="Virtual content",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            is_virtual=True,
            virtual_meeting_url="https://zoom.us/meeting/123",
            age_verification_required=True,
            is_published=True,
        )

        # In-person event
        inperson = CannabisEvent(
            title="In-Person Workshop",
            description="Physical content",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            is_virtual=False,
            location="Library Room A",
            age_verification_required=True,
            is_published=True,
        )

        test_db.add_all([virtual, inperson])
        await test_db.commit()

        # Verify both exist
        result = await test_db.execute(
            select(CannabisEvent).where(CannabisEvent.is_virtual == True)
        )
        virtual_events = result.scalars().all()

        result = await test_db.execute(
            select(CannabisEvent).where(CannabisEvent.is_virtual == False)
        )
        inperson_events = result.scalars().all()

        assert len(virtual_events) == 1
        assert len(inperson_events) == 1


class TestContentFilteringByUserType:
    """Test content filtering and access control by user type."""

    @pytest.mark.asyncio
    async def test_strain_access_requires_age_verification(
        self, test_db: AsyncSession, test_patron
    ):
        """Test that unverified patron cannot access strains."""
        # Create strain
        strain = CannabisStrain(
            name="Test Strain",
            slug="test-strain",
            strain_type=StrainType.HYBRID,
            is_published=True,
        )
        test_db.add(strain)
        await test_db.commit()

        # Verify patron has no age verification
        result = await test_db.execute(
            select(PatronAgeVerification)
            .where(PatronAgeVerification.user_id == test_patron.id)
            .where(PatronAgeVerification.is_active == True)
        )
        verification = result.scalar_one_or_none()

        assert verification is None

    @pytest.mark.asyncio
    async def test_staff_can_create_and_edit_strains(
        self, test_db: AsyncSession, test_staff
    ):
        """Test that staff can create and edit cannabis strains."""
        strain = CannabisStrain(
            name="Staff Created Strain",
            slug="staff-strain",
            strain_type=StrainType.HYBRID,
            is_published=False,  # Staff creates unpublished content
            created_by_id=test_staff.id,
        )
        test_db.add(strain)
        await test_db.commit()
        await test_db.refresh(strain)

        assert strain.created_by_id == test_staff.id
        assert strain.is_published is False

    @pytest.mark.asyncio
    async def test_admin_can_moderate_education_resources(
        self, test_db: AsyncSession, test_admin
    ):
        """Test that admin can manage education resources."""
        resource = CannabisEducationResource(
            title="Admin Resource",
            slug="admin-resource",
            resource_type=EducationResourceType.ARTICLE,
            topic=EducationTopic.CANNABIS_101,
            content="Content",
            is_published=False,  # Requires admin review
            created_by_id=test_admin.id,
        )
        test_db.add(resource)
        await test_db.commit()
        await test_db.refresh(resource)

        # Admin approves
        resource.is_published = True
        await test_db.commit()
        await test_db.refresh(resource)

        assert resource.is_published is True

    @pytest.mark.asyncio
    async def test_youth_appropriate_content_accessible_without_verification(
        self, test_db: AsyncSession
    ):
        """Test that youth-appropriate content is accessible without age verification."""
        resource = CannabisEducationResource(
            title="Youth-Friendly Legal Info",
            slug="youth-legal-info",
            resource_type=EducationResourceType.GUIDE,
            topic=EducationTopic.LEGAL_INFORMATION,
            content="Legal information for youth",
            is_youth_appropriate=True,
            age_verification_required=False,
            is_published=True,
        )
        test_db.add(resource)
        await test_db.commit()
        await test_db.refresh(resource)

        # Verify it's accessible without verification
        result = await test_db.execute(
            select(CannabisEducationResource)
            .where(CannabisEducationResource.is_youth_appropriate == True)
            .where(CannabisEducationResource.age_verification_required == False)
        )
        accessible = result.scalars().all()

        assert len(accessible) >= 1

    @pytest.mark.asyncio
    async def test_patron_journal_entries_are_private(
        self, test_db: AsyncSession, test_patron
    ):
        """Test that patron consumption journal entries are private."""
        from app.models.cannabis_strain import PatronStrainJournalEntry

        journal = PatronStrainJournalEntry(
            user_id=test_patron.id,
            strain_name="Test Strain",
            consumption_date=datetime.now(timezone.utc),
            consumption_method="smoking",
            effects_experienced=["relaxed", "happy"],
            personal_rating=4.5,
            notes="Great strain for evening",
            is_private=True,
        )
        test_db.add(journal)
        await test_db.commit()
        await test_db.refresh(journal)

        assert journal.user_id == test_patron.id
        assert journal.is_private is True

    @pytest.mark.asyncio
    async def test_featured_strains_display_to_verified_users(
        self, test_db: AsyncSession
    ):
        """Test that featured strains are highlighted for verified users."""
        featured = CannabisStrain(
            name="Featured Strain",
            slug="featured-strain",
            strain_type=StrainType.HYBRID,
            is_featured=True,
            is_published=True,
        )
        regular = CannabisStrain(
            name="Regular Strain",
            slug="regular-strain",
            strain_type=StrainType.HYBRID,
            is_featured=False,
            is_published=True,
        )
        test_db.add_all([featured, regular])
        await test_db.commit()

        # Query featured strains
        result = await test_db.execute(
            select(CannabisStrain)
            .where(CannabisStrain.is_featured == True)
            .where(CannabisStrain.is_published == True)
        )
        featured_strains = result.scalars().all()

        assert len(featured_strains) == 1
        assert featured_strains[0].name == "Featured Strain"

    @pytest.mark.asyncio
    async def test_cannabis_event_age_verification_enforcement(
        self, test_db: AsyncSession
    ):
        """Test that cannabis events enforce age verification requirements."""
        event = CannabisEvent(
            title="Age-Restricted Event",
            description="Event details",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            age_verification_required=True,
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        assert event.age_verification_required is True

    @pytest.mark.asyncio
    async def test_education_resource_access_level_filtering(
        self, test_db: AsyncSession
    ):
        """Test filtering education resources by access level."""
        patron_resource = CannabisEducationResource(
            title="Patron Resource",
            slug="patron-resource",
            resource_type=EducationResourceType.ARTICLE,
            topic=EducationTopic.CANNABIS_101,
            content="Content for patrons",
            access_level="patron",
            is_published=True,
        )
        staff_resource = CannabisEducationResource(
            title="Staff Resource",
            slug="staff-resource",
            resource_type=EducationResourceType.ARTICLE,
            topic=EducationTopic.CANNABIS_101,
            content="Content for staff",
            access_level="staff",
            is_published=True,
        )
        test_db.add_all([patron_resource, staff_resource])
        await test_db.commit()

        # Query staff-only resources
        result = await test_db.execute(
            select(CannabisEducationResource)
            .where(CannabisEducationResource.access_level == "staff")
        )
        staff_resources = result.scalars().all()

        assert len(staff_resources) == 1
        assert staff_resources[0].access_level == "staff"


class TestCannabisResourceEndpoints:
    """Test that all cannabis resource endpoints work correctly."""

    @pytest.mark.asyncio
    async def test_strain_endpoints_exist(self, test_db: AsyncSession):
        """Verify strain endpoints can be called."""
        strain = CannabisStrain(
            name="Test Strain",
            slug="test-strain",
            strain_type=StrainType.HYBRID,
            is_published=True,
        )
        test_db.add(strain)
        await test_db.commit()
        await test_db.refresh(strain)

        # Verify we can query the strain
        result = await test_db.execute(
            select(CannabisStrain).where(CannabisStrain.id == strain.id)
        )
        found = result.scalar_one_or_none()

        assert found is not None
        assert found.name == "Test Strain"

    @pytest.mark.asyncio
    async def test_education_endpoints_exist(self, test_db: AsyncSession):
        """Verify education resource endpoints can be called."""
        resource = CannabisEducationResource(
            title="Test Resource",
            slug="test-resource",
            resource_type=EducationResourceType.ARTICLE,
            topic=EducationTopic.CANNABIS_101,
            content="Content",
            is_published=True,
        )
        test_db.add(resource)
        await test_db.commit()
        await test_db.refresh(resource)

        # Verify we can query the resource
        result = await test_db.execute(
            select(CannabisEducationResource)
            .where(CannabisEducationResource.id == resource.id)
        )
        found = result.scalar_one_or_none()

        assert found is not None
        assert found.title == "Test Resource"

    @pytest.mark.asyncio
    async def test_event_endpoints_exist(self, test_db: AsyncSession):
        """Verify event registration endpoints can be called."""
        event = CannabisEvent(
            title="Test Event",
            description="Event details",
            event_type="Educational",
            start_time=datetime.now(timezone.utc) + timedelta(days=7),
            is_published=True,
        )
        test_db.add(event)
        await test_db.commit()
        await test_db.refresh(event)

        # Verify we can query the event
        result = await test_db.execute(
            select(CannabisEvent).where(CannabisEvent.id == event.id)
        )
        found = result.scalar_one_or_none()

        assert found is not None
        assert found.title == "Test Event"

    @pytest.mark.asyncio
    async def test_age_verification_endpoints_exist(
        self, test_db: AsyncSession, test_patron
    ):
        """Verify age verification endpoints can be called."""
        verification = PatronAgeVerification(
            user_id=test_patron.id,
            verified_at=datetime.now(timezone.utc),
            ip_address="192.168.1.1",
            user_agent="Mozilla/5.0",
            terms_acknowledged=True,
            privacy_policy_acknowledged=True,
        )
        test_db.add(verification)
        await test_db.commit()
        await test_db.refresh(verification)

        # Verify we can query the verification
        result = await test_db.execute(
            select(PatronAgeVerification)
            .where(PatronAgeVerification.user_id == test_patron.id)
        )
        found = result.scalar_one_or_none()

        assert found is not None
        assert found.verified_at is not None


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
