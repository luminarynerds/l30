"""
System Status Monitoring Models

Comprehensive system status monitoring and transparent health reporting capabilities.
"""
from datetime import datetime
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Enum as SQLEnum, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from ..core.database import Base


class SystemStatus(str, Enum):
    """System status levels"""
    OPERATIONAL = "operational"
    DEGRADED = "degraded"
    SLOW = "slow"
    PARTIAL_OUTAGE = "partial_outage"
    MAJOR_OUTAGE = "major_outage"
    MAINTENANCE = "maintenance"


class IssueComponent(str, Enum):
    """System components that can have issues"""
    DATABASE = "database"
    CACHE = "cache"
    SEARCH = "search"
    CIRCULATION = "circulation"
    CATALOG = "catalog"
    AUTHENTICATION = "authentication"
    API = "api"
    FRONTEND = "frontend"
    PAYMENT_GATEWAY = "payment_gateway"
    EMAIL = "email"
    SMS = "sms"
    PRINTING = "printing"
    RFID = "rfid"


class SystemStatusLog(Base):
    """
    Tracks system issues, maintenance windows, and status changes

    Provides transparent communication about system health to staff and patrons.
    """
    __tablename__ = "system_status_logs"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)

    # Status details
    status = Column(SQLEnum(SystemStatus), nullable=False, index=True)
    component = Column(SQLEnum(IssueComponent), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)

    # Timing
    started_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    estimated_fix_time = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    # Communication
    is_public = Column(Boolean, default=True)  # Visible to patrons
    is_scheduled = Column(Boolean, default=False)  # Planned maintenance
    notified_staff = Column(Boolean, default=False)
    notified_patrons = Column(Boolean, default=False)

    # Staff tracking
    reported_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Resolution
    resolution_notes = Column(Text, nullable=True)

    # Relationships
    organization = relationship("Organization")
    reported_by = relationship("User", foreign_keys=[reported_by_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_id])


class SystemHealthMetrics(Base):
    """
    Real-time performance metrics

    Records response times, resource usage, and error rates for health monitoring.
    """
    __tablename__ = "system_health_metrics"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)

    # Timing
    recorded_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    # Performance metrics
    response_time_p50_ms = Column(Float, nullable=True)
    response_time_p95_ms = Column(Float, nullable=True)
    response_time_p99_ms = Column(Float, nullable=True)

    # Resource usage
    cpu_usage_percent = Column(Float, nullable=True)
    memory_usage_percent = Column(Float, nullable=True)
    disk_usage_percent = Column(Float, nullable=True)

    # Error rates
    error_rate_percent = Column(Float, nullable=True)
    error_count = Column(Integer, default=0)

    # Flags
    is_degraded = Column(Boolean, default=False, index=True)

    # Relationships
    organization = relationship("Organization")
