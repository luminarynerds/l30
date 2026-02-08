"""System Monitoring models for Little Schitt Creek Library.

Application health, performance metrics, and system monitoring.
"""

import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Float, Boolean, Enum as SQLEnum, JSON
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class MetricType(str, enum.Enum):
    """Types of system metrics."""
    CPU = "cpu"
    MEMORY = "memory"
    DISK = "disk"
    NETWORK = "network"
    DATABASE = "database"
    API_RESPONSE = "api_response"
    QUEUE_LENGTH = "queue_length"
    ERROR_RATE = "error_rate"


class AlertSeverity(str, enum.Enum):
    """Alert severity levels."""
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class SystemMetric(Base, TimestampMixin):
    """System performance and health metrics."""
    __tablename__ = "system_metrics"

    id = Column(Integer, primary_key=True, index=True)

    # Metric identification
    metric_type = Column(
        SQLEnum(MetricType, name='metric_type_enum', native_enum=False),
        nullable=False,
        index=True
    )
    metric_name = Column(String(100), nullable=False)

    # Values
    value = Column(Float, nullable=False)
    threshold_warning = Column(Float, nullable=True)
    threshold_critical = Column(Float, nullable=True)

    # Status
    is_alert = Column(Boolean, default=False, index=True)
    timestamp = Column(DateTime(timezone=True), default=func.now(), index=True)


class SystemAlert(Base, TimestampMixin):
    """System alerts and notifications."""
    __tablename__ = "system_alerts"

    id = Column(Integer, primary_key=True, index=True)

    # Alert details
    alert_type = Column(String(100), nullable=False, index=True)
    message = Column(Text, nullable=False)
    severity = Column(
        SQLEnum(AlertSeverity, name='alert_severity_enum', native_enum=False),
        default=AlertSeverity.INFO,
        nullable=False
    )

    # Status
    is_active = Column(Boolean, default=True, index=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    # Details
    component = Column(String(100), nullable=True)
    error_details = Column(JSON, nullable=True)
