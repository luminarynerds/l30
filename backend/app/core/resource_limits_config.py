# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Centralized Resource Limits Configuration Module

This module consolidates all hardcoded resource limits, thresholds, and capacity
constraints used across the application. It provides a single source of truth for:
- Database connection pooling
- Password security requirements
- SMS/messaging constraints
- Cache and memory management
- Service WebSocket and queue limits
- Security thresholds
- Docker resource allocations

All values are configurable via environment variables for flexible deployment
across different environments (development, staging, production).

Benefits:
- Single point of maintenance for all resource limits
- Easy configuration per deployment environment
- Centralized validation logic
- Prevents inconsistencies and hardcoding throughout codebase
- Facilitates capacity planning and performance tuning
"""

import os
from dataclasses import dataclass, field
from typing import Dict, Optional, Tuple


@dataclass
class DatabaseLimits:
    """
    Database connection pool configuration.

    These limits control how many connections are maintained to the database
    and how long they persist. Proper configuration prevents connection exhaustion
    and improves application performance.

    NOTE: The authoritative pool configuration lives in config.py (Settings class).
    These defaults should match config.py to avoid confusion.
    """

    # Size of the connection pool to maintain (steady-state connections)
    # Higher values: better concurrency handling, more memory usage
    # Lower values: less memory, potential bottleneck under load
    pool_size: int = field(default=10)

    # Maximum overflow connections beyond pool_size
    # These are temporary connections created when pool is exhausted
    max_overflow: int = field(default=15)

    # Timeout in seconds waiting for a connection from the pool
    # If exceeded, connection attempt fails with timeout error
    pool_timeout: int = field(default=30)

    # Recycle connections after this many seconds
    # Prevents "stale connection" errors and clears long-lived connections
    # PostgreSQL default idle timeout is often 5-10 minutes (300-600 sec)
    pool_recycle: int = field(default=1800)

    @classmethod
    def from_env(cls) -> "DatabaseLimits":
        """Load database limits from environment variables."""
        return cls(
            pool_size=int(os.getenv("DB_POOL_SIZE", "10")),
            max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "15")),
            pool_timeout=int(os.getenv("DB_POOL_TIMEOUT", "30")),
            pool_recycle=int(os.getenv("DB_POOL_RECYCLE", "1800")),
        )


@dataclass
class PasswordLimits:
    """
    Password security requirements.

    These constraints enforce password strength policies and prevent
    password reuse attacks through history tracking.
    """

    # Minimum password length required for user accounts
    # NIST SP 800-63B recommends minimum 8 characters for user-chosen passwords
    min_length: int = field(default=8)

    # Number of previous password hashes to store for reuse prevention
    # Users cannot set a new password that matches any of these previous hashes
    # Typical value: 5-12 previous passwords
    history_count: int = field(default=5)

    @classmethod
    def from_env(cls) -> "PasswordLimits":
        """Load password limits from environment variables."""
        return cls(
            min_length=int(os.getenv("PASSWORD_MIN_LENGTH", "8")),
            history_count=int(os.getenv("PASSWORD_HISTORY_COUNT", "5")),
        )


@dataclass
class SMSConfiguration:
    """
    SMS messaging cost and constraints.

    SMS service providers typically charge per segment. A segment is a portion
    of a message with character limit depending on encoding (GSM or Unicode).
    """

    # Cost per SMS segment in cents (US currency)
    # Used for billing calculations and cost estimation
    cost_per_segment_cents: float = field(default=1.0)

    # Maximum number of segments allowed per single message
    # Prevents unlimited message splitting and uncontrolled costs
    # Typical limit: 3-5 segments (480-800 characters)
    max_segments_per_message: int = field(default=3)

    # Length of SMS verification codes sent to users
    # Standard practice: 6 digits (1 million combinations)
    # Provides good balance between security and memorability
    verification_code_length: int = field(default=6)

    @classmethod
    def from_env(cls) -> "SMSConfiguration":
        """Load SMS configuration from environment variables."""
        return cls(
            cost_per_segment_cents=float(os.getenv("SMS_COST_PER_SEGMENT_CENTS", "1.0")),
            max_segments_per_message=int(os.getenv("SMS_MAX_SEGMENTS_PER_MESSAGE", "3")),
            verification_code_length=int(os.getenv("SMS_VERIFICATION_CODE_LENGTH", "6")),
        )


@dataclass
class MessageSizes:
    """
    SMS message size limits based on GSM and Unicode encoding.

    SMS uses different character limits depending on encoding:
    - GSM 7-bit: Standard characters (a-z, digits, some symbols)
    - Unicode: Extended characters, emojis, international scripts

    Concatenated messages (multi-part) have slightly lower limits due to
    the need for UDH (User Data Header) metadata.
    """

    # Characters per SMS segment in GSM 7-bit encoding
    # GSM standard allows 160 characters per segment
    gsm_chars_per_segment: int = field(default=160)

    # Characters per SMS segment in GSM when message is concatenated
    # Reduced by 7 chars to accommodate UDH header
    gsm_chars_per_concat_segment: int = field(default=153)

    # Characters per SMS segment in Unicode encoding
    # Unicode limit is lower: 70 characters per segment
    unicode_chars_per_segment: int = field(default=70)

    # Characters per SMS segment in Unicode when concatenated
    # Reduced by 3 chars to accommodate UDH header
    unicode_chars_per_concat_segment: int = field(default=67)

    @classmethod
    def from_env(cls) -> "MessageSizes":
        """Load message size limits from environment variables."""
        return cls(
            gsm_chars_per_segment=int(os.getenv("GSM_CHARS_PER_SEGMENT", "160")),
            gsm_chars_per_concat_segment=int(os.getenv("GSM_CHARS_PER_CONCAT_SEGMENT", "153")),
            unicode_chars_per_segment=int(os.getenv("UNICODE_CHARS_PER_SEGMENT", "70")),
            unicode_chars_per_concat_segment=int(os.getenv("UNICODE_CHARS_PER_CONCAT_SEGMENT", "67")),
        )


@dataclass
class CacheSettings:
    """
    In-memory cache and distributed lock configuration.

    Cache is critical for performance. Memory thresholds trigger warnings
    and circuit breaking to prevent cache invalidation and application crashes.
    """

    # Memory usage threshold that triggers warning logs
    # Value is a fraction (0.0-1.0) representing percentage of available memory
    # 0.85 = warn when 85% of memory is used
    memory_warning_threshold: float = field(default=0.85)

    # Memory usage threshold that triggers critical alerts
    # Must be > memory_warning_threshold
    # Applications should fail fast at this level to prevent total memory exhaustion
    memory_critical_threshold: float = field(default=0.95)

    # Default timeout in seconds for distributed locks
    # Prevents deadlocks by ensuring locks eventually expire
    default_lock_timeout: int = field(default=30)

    # Delay in seconds between lock acquisition retry attempts
    # Low value: aggressive retrying, higher CPU usage
    # High value: longer wait times, but less resource intensive
    default_lock_retry_delay: float = field(default=0.1)

    # Maximum number of retries for lock acquisition
    # Combined with retry_delay: max_retries * retry_delay = max total wait time
    # 50 * 0.1 = 5 seconds maximum wait for lock
    default_lock_max_retries: int = field(default=50)

    # TTL (Time To Live) in seconds for permission cache entries
    # Shorter = fresher permissions, higher cache miss rate
    # Longer = better performance, stale permission risk
    permission_cache_ttl: int = field(default=300)

    @classmethod
    def from_env(cls) -> "CacheSettings":
        """Load cache settings from environment variables."""
        return cls(
            memory_warning_threshold=float(os.getenv("MEMORY_WARNING_THRESHOLD", "0.85")),
            memory_critical_threshold=float(os.getenv("MEMORY_CRITICAL_THRESHOLD", "0.95")),
            default_lock_timeout=int(os.getenv("DEFAULT_LOCK_TIMEOUT", "30")),
            default_lock_retry_delay=float(os.getenv("DEFAULT_LOCK_RETRY_DELAY", "0.1")),
            default_lock_max_retries=int(os.getenv("DEFAULT_LOCK_MAX_RETRIES", "50")),
            permission_cache_ttl=int(os.getenv("PERMISSION_CACHE_TTL", "300")),
        )


@dataclass
class ServiceWebSocketQueue:
    """
    WebSocket and message queue limits for service communication.

    Controls resource consumption for real-time communications like RFID
    scanning events and live updates.
    """

    # Maximum messages queued per client connection
    # Prevents memory exhaustion from clients that don't consume messages
    # Excess messages are dropped or client disconnected
    max_queue_size_per_client: int = field(default=100)

    # Time to live for messages in queue (seconds)
    # Old messages are automatically discarded
    message_ttl_seconds: int = field(default=300)

    # Session timeout for WebSocket connections (seconds)
    # Inactive connections are closed and recreated on next activity
    session_ttl_seconds: int = field(default=600)

    # Interval for cleanup of expired messages and sessions (seconds)
    # Determines frequency of garbage collection
    cleanup_interval_seconds: int = field(default=60)

    # API timeout for service requests (milliseconds)
    # Prevents hanging requests from blocking threads indefinitely
    api_timeout_ms: int = field(default=30000)

    # Interval for WebSocket ping/pong keepalive (milliseconds)
    # Detects dead connections and prevents proxy timeout
    websocket_ping_interval_ms: int = field(default=30000)

    # Maximum reconnection delay after connection loss (milliseconds)
    # Prevents overwhelming server with reconnection attempts
    websocket_max_reconnect_delay_ms: int = field(default=30000)

    # Interval for auto-saving state to persistent storage (milliseconds)
    # Balances performance (less I/O) with data durability
    auto_save_interval_ms: int = field(default=30000)

    @classmethod
    def from_env(cls) -> "ServiceWebSocketQueue":
        """Load WebSocket and queue settings from environment variables."""
        return cls(
            max_queue_size_per_client=int(os.getenv("RFID_MAX_QUEUE_SIZE_PER_CLIENT", "100")),
            message_ttl_seconds=int(os.getenv("RFID_MESSAGE_TTL_SECONDS", "300")),
            session_ttl_seconds=int(os.getenv("RFID_SESSION_TTL_SECONDS", "600")),
            cleanup_interval_seconds=int(os.getenv("RFID_CLEANUP_INTERVAL_SECONDS", "60")),
            api_timeout_ms=int(os.getenv("API_TIMEOUT_MS", "30000")),
            websocket_ping_interval_ms=int(os.getenv("WEBSOCKET_PING_INTERVAL_MS", "30000")),
            websocket_max_reconnect_delay_ms=int(os.getenv("WEBSOCKET_MAX_RECONNECT_DELAY_MS", "30000")),
            auto_save_interval_ms=int(os.getenv("AUTO_SAVE_INTERVAL_MS", "30000")),
        )


@dataclass
class SecurityThresholds:
    """
    User authentication and security enforcement thresholds.

    Protects accounts from brute force attacks through rate limiting
    and account lockout mechanisms.
    """

    # Maximum failed login attempts before account lockout
    # Standard practice: 3-5 attempts
    max_login_attempts: int = field(default=5)

    # Account lockout duration in minutes
    # After this period, failed attempt counter resets
    # 15 minutes is standard: painful enough to deter brute force,
    # not so long that legitimate users are locked out indefinitely
    lockout_duration_minutes: int = field(default=15)

    # Grace period for expired cards before marking as fully expired (days)
    # Allows brief period to replace card after expiration date passes
    card_expiration_grace_period_days: int = field(default=7)

    @classmethod
    def from_env(cls) -> "SecurityThresholds":
        """Load security thresholds from environment variables."""
        return cls(
            max_login_attempts=int(os.getenv("MAX_LOGIN_ATTEMPTS", "5")),
            lockout_duration_minutes=int(os.getenv("LOCKOUT_DURATION_MINUTES", "15")),
            card_expiration_grace_period_days=int(os.getenv("CARD_EXPIRATION_GRACE_PERIOD_DAYS", "7")),
        )


@dataclass
class RangeResponseLimits:
    """
    HTTP Range request handling for file downloads.

    Controls how file ranges are served to prevent excessive resource
    consumption from malformed or malicious range requests.
    """

    # Default chunk size for streaming responses (bytes)
    # 65536 = 64KB, a good balance for most network conditions
    # Larger: fewer network packets, higher memory per chunk
    # Smaller: more packets, lower latency perception
    default_chunk_size: int = field(default=65536)

    # Maximum number of separate ranges per request
    # Prevents resource exhaustion from requests like: bytes=0-100,200-300,...x1000
    # RFC 7233 recommends limiting this, common max: 5-20
    max_ranges: int = field(default=10)

    @classmethod
    def from_env(cls) -> "RangeResponseLimits":
        """Load range response limits from environment variables."""
        return cls(
            default_chunk_size=int(os.getenv("DEFAULT_CHUNK_SIZE", "65536")),
            max_ranges=int(os.getenv("MAX_RANGES", "10")),
        )


@dataclass
class AgeRestrictions:
    """
    Age-based regulatory thresholds.

    COPPA (Children's Online Privacy Protection Act) requires special
    privacy handling for users under 13 in the United States.
    """

    # Age threshold for COPPA compliance (years)
    # Users below this age require parental consent for data collection
    # Set by US federal law (COPPA), applies to children under 13
    coppa_age_threshold: int = field(default=13)

    @classmethod
    def from_env(cls) -> "AgeRestrictions":
        """Load age restrictions from environment variables."""
        return cls(
            coppa_age_threshold=int(os.getenv("COPPA_AGE_THRESHOLD", "13")),
        )


@dataclass
class BusinessLogic:
    """
    Application-specific business rules and thresholds.

    These limits implement domain-specific business logic for features
    like assessments, quizzes, and progress tracking.
    """

    # Minimum percentage score required to pass a quiz (0-100)
    # 70% is standard for educational assessments
    quiz_passing_threshold: int = field(default=70)

    @classmethod
    def from_env(cls) -> "BusinessLogic":
        """Load business logic settings from environment variables."""
        return cls(
            quiz_passing_threshold=int(os.getenv("QUIZ_PASSING_THRESHOLD", "70")),
        )


@dataclass
class DockerResourceLimits:
    """
    Container resource limits and reservations from docker-compose.

    These values define CPU and memory constraints for Docker containers.
    They ensure fair resource allocation and prevent one service from
    starving others.

    Format:
    - CPUs: decimal (e.g., '2', '0.5')
    - Memory: string with unit (e.g., '2G', '512M')
    """

    # Database container limits
    db_cpus_limit: str = field(default="2")
    db_cpus_reserved: str = field(default="1")
    db_memory_limit: str = field(default="2G")
    db_memory_reserved: str = field(default="1G")

    # Redis cache container limits
    redis_cpus_limit: str = field(default="1")
    redis_cpus_reserved: str = field(default="0.5")
    redis_memory_limit: str = field(default="512M")
    redis_memory_reserved: str = field(default="256M")

    # Redis max memory configuration (megabytes)
    # Redis will start evicting keys when this limit is reached
    redis_max_memory_mb: int = field(default=256)

    # Backend API container limits
    backend_cpus_limit: str = field(default="2")
    backend_cpus_reserved: str = field(default="1")
    backend_memory_limit: str = field(default="1G")
    backend_memory_reserved: str = field(default="512M")

    # Frontend container limits
    frontend_cpus_limit: str = field(default="1")
    frontend_cpus_reserved: str = field(default="0.5")
    frontend_memory_limit: str = field(default="512M")
    frontend_memory_reserved: str = field(default="256M")

    @classmethod
    def from_env(cls) -> "DockerResourceLimits":
        """Load Docker resource limits from environment variables."""
        return cls(
            db_cpus_limit=os.getenv("DB_CPUS_LIMIT", "2"),
            db_cpus_reserved=os.getenv("DB_CPUS_RESERVED", "1"),
            db_memory_limit=os.getenv("DB_MEMORY_LIMIT", "2G"),
            db_memory_reserved=os.getenv("DB_MEMORY_RESERVED", "1G"),
            redis_cpus_limit=os.getenv("REDIS_CPUS_LIMIT", "1"),
            redis_cpus_reserved=os.getenv("REDIS_CPUS_RESERVED", "0.5"),
            redis_memory_limit=os.getenv("REDIS_MEMORY_LIMIT", "512M"),
            redis_memory_reserved=os.getenv("REDIS_MEMORY_RESERVED", "256M"),
            redis_max_memory_mb=int(os.getenv("REDIS_MAX_MEMORY_MB", "256")),
            backend_cpus_limit=os.getenv("BACKEND_CPUS_LIMIT", "2"),
            backend_cpus_reserved=os.getenv("BACKEND_CPUS_RESERVED", "1"),
            backend_memory_limit=os.getenv("BACKEND_MEMORY_LIMIT", "1G"),
            backend_memory_reserved=os.getenv("BACKEND_MEMORY_RESERVED", "512M"),
            frontend_cpus_limit=os.getenv("FRONTEND_CPUS_LIMIT", "1"),
            frontend_cpus_reserved=os.getenv("FRONTEND_CPUS_RESERVED", "0.5"),
            frontend_memory_limit=os.getenv("FRONTEND_MEMORY_LIMIT", "512M"),
            frontend_memory_reserved=os.getenv("FRONTEND_MEMORY_RESERVED", "256M"),
        )


class ResourceLimitsConfig:
    """
    Master configuration class consolidating all resource limits and thresholds.

    This class provides a single point of access for all resource constraints
    used throughout the application. It enforces validation rules and provides
    helper methods for common operations.

    Usage:
        config = ResourceLimitsConfig()
        db_pool_size = config.database.pool_size
        password_min_len = config.passwords.min_length

        # Validate all settings
        config.validate()
    """

    def __init__(
        self,
        database: Optional[DatabaseLimits] = None,
        passwords: Optional[PasswordLimits] = None,
        sms: Optional[SMSConfiguration] = None,
        message_sizes: Optional[MessageSizes] = None,
        cache: Optional[CacheSettings] = None,
        websocket_queue: Optional[ServiceWebSocketQueue] = None,
        security: Optional[SecurityThresholds] = None,
        range_response: Optional[RangeResponseLimits] = None,
        age_restrictions: Optional[AgeRestrictions] = None,
        business_logic: Optional[BusinessLogic] = None,
        docker: Optional[DockerResourceLimits] = None,
    ):
        """Initialize configuration with provided or default values."""
        self.database = database or DatabaseLimits()
        self.passwords = passwords or PasswordLimits()
        self.sms = sms or SMSConfiguration()
        self.message_sizes = message_sizes or MessageSizes()
        self.cache = cache or CacheSettings()
        self.websocket_queue = websocket_queue or ServiceWebSocketQueue()
        self.security = security or SecurityThresholds()
        self.range_response = range_response or RangeResponseLimits()
        self.age_restrictions = age_restrictions or AgeRestrictions()
        self.business_logic = business_logic or BusinessLogic()
        self.docker = docker or DockerResourceLimits()

    @classmethod
    def from_env(cls) -> "ResourceLimitsConfig":
        """
        Load entire configuration from environment variables.

        Each category class has its own from_env() method which loads
        values from environment variables with appropriate defaults.

        Returns:
            ResourceLimitsConfig: Fully configured instance with env values.
        """
        return cls(
            database=DatabaseLimits.from_env(),
            passwords=PasswordLimits.from_env(),
            sms=SMSConfiguration.from_env(),
            message_sizes=MessageSizes.from_env(),
            cache=CacheSettings.from_env(),
            websocket_queue=ServiceWebSocketQueue.from_env(),
            security=SecurityThresholds.from_env(),
            range_response=RangeResponseLimits.from_env(),
            age_restrictions=AgeRestrictions.from_env(),
            business_logic=BusinessLogic.from_env(),
            docker=DockerResourceLimits.from_env(),
        )

    def validate(self) -> Tuple[bool, str]:
        """
        Validate all resource limit configurations for consistency.

        Ensures that interdependent limits make logical sense and don't
        contradict each other (e.g., max_overflow >= pool_size).

        Returns:
            Tuple[bool, str]: (is_valid, error_message)
                is_valid=True if all validations pass
                error_message contains details if validation fails
        """
        # Validate database pool configuration
        if self.database.max_overflow < self.database.pool_size:
            return (
                False,
                f"Database max_overflow ({self.database.max_overflow}) must be >= "
                f"pool_size ({self.database.pool_size})",
            )

        if self.database.pool_timeout <= 0:
            return False, "Database pool_timeout must be > 0"

        if self.database.pool_recycle <= 0:
            return False, "Database pool_recycle must be > 0"

        # Validate password settings
        if self.passwords.min_length < 4:
            return False, "Password min_length should be at least 4 characters"

        if self.passwords.history_count < 1:
            return False, "Password history_count must be >= 1"

        # Validate SMS configuration
        if self.sms.max_segments_per_message < 1:
            return False, "SMS max_segments_per_message must be >= 1"

        if self.sms.verification_code_length < 4:
            return False, "SMS verification_code_length should be at least 4"

        if self.sms.cost_per_segment_cents < 0:
            return False, "SMS cost_per_segment_cents must be >= 0"

        # Validate message sizes
        if self.message_sizes.gsm_chars_per_segment <= 0:
            return False, "GSM chars_per_segment must be > 0"

        if self.message_sizes.gsm_chars_per_concat_segment >= self.message_sizes.gsm_chars_per_segment:
            return (
                False,
                "GSM chars_per_concat_segment must be < chars_per_segment "
                f"({self.message_sizes.gsm_chars_per_concat_segment} >= "
                f"{self.message_sizes.gsm_chars_per_segment})",
            )

        if self.message_sizes.unicode_chars_per_segment <= 0:
            return False, "Unicode chars_per_segment must be > 0"

        if self.message_sizes.unicode_chars_per_concat_segment >= self.message_sizes.unicode_chars_per_segment:
            return (
                False,
                "Unicode chars_per_concat_segment must be < chars_per_segment "
                f"({self.message_sizes.unicode_chars_per_concat_segment} >= "
                f"{self.message_sizes.unicode_chars_per_segment})",
            )

        # Validate cache memory thresholds
        if not self._validate_memory_thresholds():
            return (
                False,
                "Cache memory_critical_threshold must be > memory_warning_threshold "
                f"({self.cache.memory_critical_threshold} <= {self.cache.memory_warning_threshold})",
            )

        if self.cache.memory_warning_threshold <= 0 or self.cache.memory_warning_threshold > 1:
            return False, "Cache memory_warning_threshold must be between 0 and 1"

        if self.cache.memory_critical_threshold <= 0 or self.cache.memory_critical_threshold > 1:
            return False, "Cache memory_critical_threshold must be between 0 and 1"

        # Validate lock settings
        if self.cache.default_lock_timeout <= 0:
            return False, "Cache default_lock_timeout must be > 0"

        if self.cache.default_lock_retry_delay <= 0:
            return False, "Cache default_lock_retry_delay must be > 0"

        if self.cache.default_lock_max_retries < 1:
            return False, "Cache default_lock_max_retries must be >= 1"

        if self.cache.permission_cache_ttl < 0:
            return False, "Cache permission_cache_ttl must be >= 0"

        # Validate WebSocket/Queue settings
        if self.websocket_queue.max_queue_size_per_client < 1:
            return False, "WebSocket max_queue_size_per_client must be >= 1"

        if self.websocket_queue.message_ttl_seconds < 0:
            return False, "WebSocket message_ttl_seconds must be >= 0"

        if self.websocket_queue.session_ttl_seconds < 0:
            return False, "WebSocket session_ttl_seconds must be >= 0"

        if self.websocket_queue.cleanup_interval_seconds <= 0:
            return False, "WebSocket cleanup_interval_seconds must be > 0"

        if self.websocket_queue.api_timeout_ms <= 0:
            return False, "WebSocket api_timeout_ms must be > 0"

        if self.websocket_queue.websocket_ping_interval_ms <= 0:
            return False, "WebSocket websocket_ping_interval_ms must be > 0"

        if self.websocket_queue.websocket_max_reconnect_delay_ms <= 0:
            return False, "WebSocket websocket_max_reconnect_delay_ms must be > 0"

        if self.websocket_queue.auto_save_interval_ms <= 0:
            return False, "WebSocket auto_save_interval_ms must be > 0"

        # Validate security thresholds
        if self.security.max_login_attempts < 1:
            return False, "Security max_login_attempts must be >= 1"

        if self.security.lockout_duration_minutes < 1:
            return False, "Security lockout_duration_minutes must be >= 1"

        if self.security.card_expiration_grace_period_days < 0:
            return False, "Security card_expiration_grace_period_days must be >= 0"

        # Validate range response limits
        if self.range_response.default_chunk_size < 1024:  # Minimum 1KB
            return False, "Range response chunk_size must be at least 1KB"

        if self.range_response.max_ranges < 1:
            return False, "Range response max_ranges must be >= 1"

        # Validate age restrictions
        if self.age_restrictions.coppa_age_threshold < 0:
            return False, "Age restrictions COPPA threshold must be >= 0"

        # Validate business logic
        if self.business_logic.quiz_passing_threshold < 0 or self.business_logic.quiz_passing_threshold > 100:
            return False, "Business logic quiz_passing_threshold must be between 0-100"

        return True, "All validations passed"

    def _validate_memory_thresholds(self) -> bool:
        """
        Validate that memory thresholds are in correct order.

        Critical threshold must be strictly greater than warning threshold
        to ensure proper escalation of memory warnings.

        Returns:
            bool: True if thresholds are valid, False otherwise.
        """
        return self.cache.memory_critical_threshold > self.cache.memory_warning_threshold

    def get_all_limits(self) -> Dict[str, Dict[str, any]]:
        """
        Return all resource limits as a nested dictionary.

        Useful for logging, debugging, or API responses that need to show
        all current limits in a structured format.

        Returns:
            Dict: Nested dictionary with all configuration values.
        """
        return {
            "database": {
                "pool_size": self.database.pool_size,
                "max_overflow": self.database.max_overflow,
                "pool_timeout": self.database.pool_timeout,
                "pool_recycle": self.database.pool_recycle,
            },
            "passwords": {
                "min_length": self.passwords.min_length,
                "history_count": self.passwords.history_count,
            },
            "sms": {
                "cost_per_segment_cents": self.sms.cost_per_segment_cents,
                "max_segments_per_message": self.sms.max_segments_per_message,
                "verification_code_length": self.sms.verification_code_length,
            },
            "message_sizes": {
                "gsm_chars_per_segment": self.message_sizes.gsm_chars_per_segment,
                "gsm_chars_per_concat_segment": self.message_sizes.gsm_chars_per_concat_segment,
                "unicode_chars_per_segment": self.message_sizes.unicode_chars_per_segment,
                "unicode_chars_per_concat_segment": self.message_sizes.unicode_chars_per_concat_segment,
            },
            "cache": {
                "memory_warning_threshold": self.cache.memory_warning_threshold,
                "memory_critical_threshold": self.cache.memory_critical_threshold,
                "default_lock_timeout": self.cache.default_lock_timeout,
                "default_lock_retry_delay": self.cache.default_lock_retry_delay,
                "default_lock_max_retries": self.cache.default_lock_max_retries,
                "permission_cache_ttl": self.cache.permission_cache_ttl,
            },
            "websocket_queue": {
                "max_queue_size_per_client": self.websocket_queue.max_queue_size_per_client,
                "message_ttl_seconds": self.websocket_queue.message_ttl_seconds,
                "session_ttl_seconds": self.websocket_queue.session_ttl_seconds,
                "cleanup_interval_seconds": self.websocket_queue.cleanup_interval_seconds,
                "api_timeout_ms": self.websocket_queue.api_timeout_ms,
                "websocket_ping_interval_ms": self.websocket_queue.websocket_ping_interval_ms,
                "websocket_max_reconnect_delay_ms": self.websocket_queue.websocket_max_reconnect_delay_ms,
                "auto_save_interval_ms": self.websocket_queue.auto_save_interval_ms,
            },
            "security": {
                "max_login_attempts": self.security.max_login_attempts,
                "lockout_duration_minutes": self.security.lockout_duration_minutes,
                "card_expiration_grace_period_days": self.security.card_expiration_grace_period_days,
            },
            "range_response": {
                "default_chunk_size": self.range_response.default_chunk_size,
                "max_ranges": self.range_response.max_ranges,
            },
            "age_restrictions": {
                "coppa_age_threshold": self.age_restrictions.coppa_age_threshold,
            },
            "business_logic": {
                "quiz_passing_threshold": self.business_logic.quiz_passing_threshold,
            },
            "docker": {
                "db_cpus_limit": self.docker.db_cpus_limit,
                "db_cpus_reserved": self.docker.db_cpus_reserved,
                "db_memory_limit": self.docker.db_memory_limit,
                "db_memory_reserved": self.docker.db_memory_reserved,
                "redis_cpus_limit": self.docker.redis_cpus_limit,
                "redis_cpus_reserved": self.docker.redis_cpus_reserved,
                "redis_memory_limit": self.docker.redis_memory_limit,
                "redis_memory_reserved": self.docker.redis_memory_reserved,
                "redis_max_memory_mb": self.docker.redis_max_memory_mb,
                "backend_cpus_limit": self.docker.backend_cpus_limit,
                "backend_cpus_reserved": self.docker.backend_cpus_reserved,
                "backend_memory_limit": self.docker.backend_memory_limit,
                "backend_memory_reserved": self.docker.backend_memory_reserved,
                "frontend_cpus_limit": self.docker.frontend_cpus_limit,
                "frontend_cpus_reserved": self.docker.frontend_cpus_reserved,
                "frontend_memory_limit": self.docker.frontend_memory_limit,
                "frontend_memory_reserved": self.docker.frontend_memory_reserved,
            },
        }

    def format_chunk_size(self) -> str:
        """
        Return formatted string representation of default chunk size.

        Returns:
            str: Human-readable size like "64KB" or "1MB".
        """
        size = self.range_response.default_chunk_size
        if size >= 1024 * 1024:
            return f"{size / (1024 * 1024):.0f}MB"
        elif size >= 1024:
            return f"{size / 1024:.0f}KB"
        return f"{size}B"

    def format_memory_threshold_warning(self) -> str:
        """
        Return formatted string for memory warning threshold.

        Returns:
            str: Percentage representation like "85%".
        """
        return f"{self.cache.memory_warning_threshold * 100:.0f}%"

    def format_memory_threshold_critical(self) -> str:
        """
        Return formatted string for memory critical threshold.

        Returns:
            str: Percentage representation like "95%".
        """
        return f"{self.cache.memory_critical_threshold * 100:.0f}%"

    def get_database_limits(self) -> DatabaseLimits:
        """Get database connection pool limits."""
        return self.database

    def get_security_limits(self) -> SecurityThresholds:
        """Get security thresholds."""
        return self.security

    def get_sms_limits(self) -> SMSConfiguration:
        """Get SMS messaging limits."""
        return self.sms

    def get_cache_settings(self) -> CacheSettings:
        """Get cache configuration settings."""
        return self.cache

    def get_message_segment_limit(self, is_unicode: bool = False) -> int:
        """
        Get character limit for single SMS segment.

        Args:
            is_unicode (bool): If True, return Unicode limit; otherwise GSM limit.

        Returns:
            int: Maximum characters per segment.
        """
        if is_unicode:
            return self.message_sizes.unicode_chars_per_segment
        return self.message_sizes.gsm_chars_per_segment

    def get_message_concat_limit(self, is_unicode: bool = False) -> int:
        """
        Get character limit for concatenated SMS segment.

        Args:
            is_unicode (bool): If True, return Unicode limit; otherwise GSM limit.

        Returns:
            int: Maximum characters per concatenated segment.
        """
        if is_unicode:
            return self.message_sizes.unicode_chars_per_concat_segment
        return self.message_sizes.gsm_chars_per_concat_segment

    def __repr__(self) -> str:
        """Return string representation of configuration."""
        return (
            f"ResourceLimitsConfig(database={self.database}, "
            f"passwords={self.passwords}, sms={self.sms}, "
            f"message_sizes={self.message_sizes}, cache={self.cache}, "
            f"websocket_queue={self.websocket_queue}, security={self.security}, "
            f"range_response={self.range_response}, age_restrictions={self.age_restrictions}, "
            f"business_logic={self.business_logic}, docker={self.docker})"
        )


# Global singleton instance for convenient access throughout the application
_config_instance: Optional[ResourceLimitsConfig] = None


def get_resource_limits_config() -> ResourceLimitsConfig:
    """
    Get the global resource limits configuration instance.

    Implements lazy initialization and singleton pattern for convenient
    access throughout the application.

    Returns:
        ResourceLimitsConfig: Global configuration instance.

    Usage:
        from backend.app.core.resource_limits_config import get_resource_limits_config

        config = get_resource_limits_config()
        pool_size = config.database.pool_size
    """
    global _config_instance
    if _config_instance is None:
        _config_instance = ResourceLimitsConfig.from_env()
        is_valid, error_msg = _config_instance.validate()
        if not is_valid:
            raise ValueError(f"Resource limits configuration validation failed: {error_msg}")
    return _config_instance


def reset_resource_limits_config() -> None:
    """
    Reset the global resource limits configuration instance.

    Useful for testing or runtime reconfiguration. After calling this,
    the next call to get_resource_limits_config() will reload from
    environment variables.
    """
    global _config_instance
    _config_instance = None
