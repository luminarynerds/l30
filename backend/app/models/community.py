"""Community features - staff bios, Ernie sightings, cookie of the week."""

from sqlalchemy import (Boolean, Column, Date, DateTime, ForeignKey, Integer,
                        String, Text)
from sqlalchemy.sql import func
from app.models.mixins import TimestampMixin

from ..core.database import Base


class StaffBio(Base, TimestampMixin):
    """
    Staff Biography - introduce library staff to the community.

    Examples:
    - Marlene (Director)
    - Stevie (Assistant Director)
    - Patty (Reference Librarian with 40 years experience)
    - Thel (Circulation)
    - Jasmine (Youth Services)
    - Donna Fay (Elmdale Branch Manager)
    """

    __tablename__ = "staff_bios"

    id = Column(Integer, primary_key=True, index=True)
    staff_name = Column(String(100), nullable=False)
    role = Column(String(100), nullable=False)
    bio = Column(Text, nullable=False)

    # Optional fields
    photo_url = Column(String(500), nullable=True)
    fun_fact = Column(String(500), nullable=True)
    favorite_book = Column(String(200), nullable=True)
    years_of_service = Column(Integer, nullable=True)

    # Display
    is_visible = Column(Boolean, default=True, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)

    # Link to user account (optional)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<StaffBio(staff_name='{self.staff_name}', role='{self.role}')>"


class ErnieSighting(Base):
    """
    Ernie the Cat Sighting - track where Ernie (the library cat) is currently hanging out.

    Ernie IV has been at the library since 2021, continuing a noble lineage dating to 1973.
    """

    __tablename__ = "ernie_sightings"

    id = Column(Integer, primary_key=True, index=True)
    location = Column(String(100), nullable=False)
    activity = Column(String(200), nullable=False)

    # When and who
    spotted_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    reported_by = Column(String(100), nullable=False)
    reported_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    # Optional photo
    photo_url = Column(String(500), nullable=True)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    def __repr__(self) -> str:
        return (
            f"<ErnieSighting(location='{self.location}', activity='{self.activity}')>"
        )


class CookieOfTheWeek(Base):
    """
    Cookie of the Week - Donna Fay's famous Friday cookies at Elmdale Branch.

    Every Friday at 10 AM, Elmdale Branch has fresh homemade cookies!
    """

    __tablename__ = "cookie_of_week"

    id = Column(Integer, primary_key=True, index=True)
    flavor = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)

    # When
    week_of = Column(Date, nullable=False, index=True)  # Monday of the week
    next_friday = Column(Date, nullable=False)

    # Who made it
    set_by = Column(String(100), default="Donna Fay", nullable=False)
    set_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    # Recipe (optional)
    recipe_url = Column(String(500), nullable=True)
    is_classic_recipe = Column(
        Boolean, default=False, nullable=False
    )  # Grandma's recipe

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    def __repr__(self) -> str:
        return f"<CookieOfTheWeek(flavor='{self.flavor}', next_friday='{self.next_friday}')>"
