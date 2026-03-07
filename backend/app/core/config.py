from functools import lru_cache
from urllib.parse import urljoin

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings



class Settings(BaseSettings):
    # App
    app_name: str = "LSC Library"
    debug: bool = Field(default=False, alias="DEBUG")
    frontend_url: str = Field(default="https://library2030.org", alias="FRONTEND_URL")
    public_api_base_url: str = Field(
        default="https://library2030.org", alias="PUBLIC_API_BASE_URL"
    )
    environment: str = Field(default="development", alias="ENVIRONMENT")
    app_version: str = Field(default="0.1.0", alias="APP_VERSION")

    # Database (REQUIRED - no default for security)
    database_url: str = Field(alias="DATABASE_URL")
    database_require_ssl: bool = Field(default=True, alias="DATABASE_REQUIRE_SSL")

    # Database Connection Pool (tune for horizontal scaling)
    # Total connections per instance = pool_size + max_overflow
    # Example: 3 instances with pool_size=10, max_overflow=15 = 75 total connections
    # From resource_limits_config - database pool configuration
    db_pool_size: int = Field(default=10, alias="DB_POOL_SIZE")
    db_max_overflow: int = Field(default=15, alias="DB_MAX_OVERFLOW")
    db_pool_timeout: int = Field(default=30, alias="DB_POOL_TIMEOUT")
    db_pool_recycle: int = Field(default=3600, alias="DB_POOL_RECYCLE")

    # Storage Configuration (for horizontal scaling)
    storage_backend: str = Field(default="local", alias="STORAGE_BACKEND")  # "local" or "s3"
    storage_local_path: str = Field(default="/app/uploads", alias="STORAGE_LOCAL_PATH")
    s3_bucket: str = Field(default="", alias="S3_BUCKET")
    s3_region: str = Field(default="us-east-1", alias="S3_REGION")
    s3_endpoint_url: str = Field(default="", alias="S3_ENDPOINT_URL")

    # Field-level encryption for sensitive PII (REQUIRED in production)
    # Generate with: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
    pii_encryption_key: str = Field(default="", alias="PII_ENCRYPTION_KEY")
    pii_encryption_key_previous: str = Field(default="", alias="PII_ENCRYPTION_KEY_PREVIOUS")
    pii_encryption_enabled: bool = Field(default=False, alias="PII_ENCRYPTION_ENABLED")

    @property
    def is_production(self) -> bool:
        """Check if running in production environment."""
        return self.environment == "production"

    def validate_pii_encryption(self) -> None:
        """
        Validate PII encryption configuration for production safety.

        COMPLIANCE REQUIREMENT: In production, PII encryption MUST be enabled
        and properly configured with a valid encryption key.

        This raises ValueError if validation fails, preventing application startup
        in non-compliant configuration.

        Raises:
            ValueError: If production environment lacks encryption configuration
        """
        if self.is_production:
            if not self.pii_encryption_enabled:
                raise ValueError(
                    "COMPLIANCE VIOLATION: PII_ENCRYPTION_ENABLED must be True in production. "
                    "Set PII_ENCRYPTION_ENABLED=true in your environment variables. "
                    "This is required for GDPR/CCPA compliance."
                )
            if not self.pii_encryption_key:
                raise ValueError(
                    "COMPLIANCE VIOLATION: PII_ENCRYPTION_KEY must be set in production. "
                    "Generate a key with: python -c \"from cryptography.fernet import Fernet; "
                    "print(Fernet.generate_key().decode())\" and set PII_ENCRYPTION_KEY in your environment."
                )
            # Validate the key is valid Fernet format
            try:
                from cryptography.fernet import Fernet
                Fernet(self.pii_encryption_key.encode())
            except Exception as e:
                raise ValueError(
                    f"COMPLIANCE VIOLATION: PII_ENCRYPTION_KEY is not valid. "
                    f"Generate a new key with: python -c \"from cryptography.fernet import Fernet; "
                    f"print(Fernet.generate_key().decode())\". Error: {e}"
                )

    # Redis
    redis_url: str = Field(default="redis://redis:6379/0", alias="REDIS_URL")
    redis_password: str = Field(default="", alias="REDIS_PASSWORD")
    redis_ssl: bool = Field(default=False, alias="REDIS_SSL")
    redis_ssl_cert_reqs: str = Field(default="required", alias="REDIS_SSL_CERT_REQS")
    redis_ssl_ca_certs: str = Field(default="", alias="REDIS_SSL_CA_CERTS")

    # Rate Limiting (Redis-backed distributed tracking)
    rate_limit_enabled: bool = Field(default=True, alias="RATE_LIMIT_ENABLED")

    # Cache Warming (reduces cold-start latency)
    cache_warming_enabled: bool = Field(default=True, alias="CACHE_WARMING_ENABLED")
    cache_warming_include_recommendations: bool = Field(
        default=True, alias="CACHE_WARMING_INCLUDE_RECOMMENDATIONS"
    )
    cache_warming_include_catalog: bool = Field(
        default=True, alias="CACHE_WARMING_INCLUDE_CATALOG"
    )
    cache_refresh_interval_minutes: int = Field(
        default=30, alias="CACHE_REFRESH_INTERVAL_MINUTES"
    )

    # Auth (REQUIRED - no default for security)
    secret_key: str = Field(alias="SECRET_KEY")
    algorithm: str = Field(default="HS256", alias="ALGORITHM")
    # From time_config - authentication token expiry
    access_token_expire_minutes: int = Field(
        default=15, alias="ACCESS_TOKEN_EXPIRE_MINUTES"
    )
    refresh_token_expire_days: int = Field(default=3, alias="REFRESH_TOKEN_EXPIRE_DAYS")

    # Account security (From time_config and resource_limits_config)
    max_login_attempts: int = Field(default=5, alias="MAX_LOGIN_ATTEMPTS")
    lockout_duration_minutes: int = Field(default=15, alias="LOCKOUT_DURATION_MINUTES")
    password_min_length: int = Field(default=10, alias="PASSWORD_MIN_LENGTH")

    # Token blacklist behavior when Redis is unavailable.
    # True = reject tokens when blacklist can't be checked (secure, may cause brief outages)
    # False = allow tokens through (available, but logged-out users retain access briefly)
    token_blacklist_fail_closed: bool = Field(default=False, alias="TOKEN_BLACKLIST_FAIL_CLOSED")

    # Email (SendGrid)
    sendgrid_api_key: str = Field(default="", alias="SENDGRID_API_KEY")
    from_email: str = Field(default="noreply@library2030.org", alias="FROM_EMAIL")

    # Email safeguards (notification storm prevention)
    email_daily_send_cap: int = Field(default=500, alias="EMAIL_DAILY_SEND_CAP")
    email_dedup_window_hours: int = Field(default=24, alias="EMAIL_DEDUP_WINDOW_HOURS")
    email_alert_threshold: int = Field(default=100, alias="EMAIL_ALERT_THRESHOLD")  # Alert after this many in 1 hour

    # SMS (Twilio)
    twilio_account_sid: str = Field(default="", alias="TWILIO_ACCOUNT_SID")
    twilio_auth_token: str = Field(default="", alias="TWILIO_AUTH_TOKEN")
    twilio_phone_number: str = Field(default="", alias="TWILIO_PHONE_NUMBER")
    twilio_messaging_service_sid: str = Field(default="", alias="TWILIO_MESSAGING_SERVICE_SID")
    twilio_webhook_url: str = Field(default="", alias="TWILIO_WEBHOOK_URL")

    # SMS Configuration (From resource_limits_config and time_config)
    sms_enabled: bool = Field(default=False, alias="SMS_ENABLED")
    sms_cost_per_segment_cents: int = Field(default=1, alias="SMS_COST_PER_SEGMENT_CENTS")
    sms_max_segments_per_message: int = Field(default=3, alias="SMS_MAX_SEGMENTS_PER_MESSAGE")
    sms_verification_code_length: int = Field(default=6, alias="SMS_VERIFICATION_CODE_LENGTH")
    sms_verification_expiry_minutes: int = Field(default=10, alias="SMS_VERIFICATION_EXPIRY_MINUTES")

    # SMS Do Not Disturb defaults (From time_config)
    sms_dnd_start_hour: int = Field(default=21, alias="SMS_DND_START_HOUR")  # 9 PM
    sms_dnd_end_hour: int = Field(default=8, alias="SMS_DND_END_HOUR")       # 8 AM
    sms_dnd_timezone: str = Field(default="America/New_York", alias="SMS_DND_TIMEZONE")

    # Mailchimp Integration
    mailchimp_api_key: str = Field(default="", alias="MAILCHIMP_API_KEY")
    mailchimp_server_prefix: str = Field(default="", alias="MAILCHIMP_SERVER_PREFIX")
    mailchimp_list_id: str = Field(default="", alias="MAILCHIMP_LIST_ID")

    # Email Marketing
    email_domain: str = Field(default="library2030.org", alias="EMAIL_DOMAIN")

    # Monitoring & Logging
    sentry_dsn: str = Field(default="", alias="SENTRY_DSN")
    sentry_environment: str = Field(default="development", alias="SENTRY_ENVIRONMENT")
    sentry_traces_sample_rate: float = Field(
        default=1.0, alias="SENTRY_TRACES_SAMPLE_RATE"
    )
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    log_format: str = Field(default="json", alias="LOG_FORMAT")  # "json" or "text"

    # CORS
    cors_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000,https://library2030.org",
        alias="CORS_ORIGINS",
    )

    # Scheduler settings (From time_config and financial_config)
    scheduler_enabled: bool = Field(default=True, alias="SCHEDULER_ENABLED")
    scheduler_timezone: str = Field(default="UTC", alias="SCHEDULER_TIMEZONE")
    # From time_config.circulation
    overdue_notice_interval_days: int = Field(
        default=7, alias="OVERDUE_NOTICE_INTERVAL_DAYS"
    )
    hold_expiry_days: int = Field(default=7, alias="HOLD_EXPIRY_DAYS")
    # From financial_config
    overdue_fine_per_day: str = Field(default="0.25", alias="OVERDUE_FINE_PER_DAY")

    # Scheduler Job Store (persistent job tracking)
    scheduler_job_store: str = Field(default="sqlalchemy", alias="SCHEDULER_JOB_STORE")  # "memory" or "sqlalchemy"
    scheduler_retry_enabled: bool = Field(default=True, alias="SCHEDULER_RETRY_ENABLED")
    scheduler_retry_max_attempts: int = Field(default=3, alias="SCHEDULER_RETRY_MAX_ATTEMPTS")
    scheduler_retry_initial_delay: float = Field(default=2.0, alias="SCHEDULER_RETRY_INITIAL_DELAY")
    scheduler_retry_max_delay: float = Field(default=300.0, alias="SCHEDULER_RETRY_MAX_DELAY")

    # Job Alerting (From time_config for retention)
    job_alert_enabled: bool = Field(default=True, alias="JOB_ALERT_ENABLED")
    job_alert_email: str = Field(default="", alias="JOB_ALERT_EMAIL")  # Falls back to from_email
    job_alert_warning_threshold: float = Field(default=5.0, alias="JOB_ALERT_WARNING_THRESHOLD")  # 5%
    job_alert_critical_threshold: float = Field(default=15.0, alias="JOB_ALERT_CRITICAL_THRESHOLD")  # 15%
    # From time_config.data_management
    job_log_retention_days: int = Field(default=90, alias="JOB_LOG_RETENTION_DAYS")

    # Endpoint Tracking & Monitoring
    enable_endpoint_tracking: bool = Field(
        default=True, alias="ENABLE_ENDPOINT_TRACKING"
    )
    enable_memory_profiling: bool = Field(
        default=False, alias="ENABLE_MEMORY_PROFILING"
    )
    memory_profile_sample_rate: float = Field(
        default=1.0, alias="MEMORY_PROFILE_SAMPLE_RATE"
    )

    # Lost Item Detection (From time_config.circulation and financial_config)
    lost_item_threshold_days: int = Field(
        default=30, alias="LOST_ITEM_THRESHOLD_DAYS"
    )
    # From financial_config
    lost_item_default_replacement_cost: float = Field(
        default=25.00, alias="LOST_ITEM_DEFAULT_REPLACEMENT_COST"
    )

    # Lost/Damaged Item Workflow Settings (From financial_config)
    lost_item_processing_fee: float = Field(
        default=5.00, alias="LOST_ITEM_PROCESSING_FEE"
    )
    auto_convert_overdue_to_lost: bool = Field(
        default=True, alias="AUTO_CONVERT_OVERDUE_TO_LOST"
    )
    found_item_credit_percentage: float = Field(
        default=100.0, alias="FOUND_ITEM_CREDIT_PERCENTAGE"
    )
    found_item_grace_period_days: int = Field(
        default=365, alias="FOUND_ITEM_GRACE_PERIOD_DAYS"
    )
    # From time_config.other_services
    claims_returned_review_days: int = Field(
        default=30, alias="CLAIMS_RETURNED_REVIEW_DAYS"
    )
    # From financial_config
    max_claims_per_patron_year: int = Field(
        default=3, alias="MAX_CLAIMS_PER_PATRON_YEAR"
    )

    # Damage charge percentages (of replacement cost) - From financial_config
    minor_damage_charge_pct: float = Field(
        default=0.0, alias="MINOR_DAMAGE_CHARGE_PCT"
    )
    moderate_damage_charge_pct: float = Field(
        default=25.0, alias="MODERATE_DAMAGE_CHARGE_PCT"
    )
    severe_damage_charge_pct: float = Field(
        default=50.0, alias="SEVERE_DAMAGE_CHARGE_PCT"
    )
    total_loss_damage_charge_pct: float = Field(
        default=100.0, alias="TOTAL_LOSS_DAMAGE_CHARGE_PCT"
    )

    # Virus Scanning
    virus_scan_enabled: bool = Field(default=True, alias="VIRUS_SCAN_ENABLED")
    virus_scan_fail_on_error: bool = Field(default=True, alias="VIRUS_SCAN_FAIL_ON_ERROR")
    clamav_socket: str = Field(default="/var/run/clamav/clamd.sock", alias="CLAMAV_SOCKET")
    clamav_host: str = Field(default="", alias="CLAMAV_HOST")
    clamav_port: int = Field(default=3310, alias="CLAMAV_PORT")

    # SIP2 (Self-Checkout Kiosk Integration)
    sip2_enabled: bool = Field(default=False, alias="SIP2_ENABLED")
    sip2_host: str = Field(default="127.0.0.1", alias="SIP2_HOST")
    sip2_port: int = Field(default=6001, alias="SIP2_PORT")
    sip2_institution_id: str = Field(default="LSC", alias="SIP2_INSTITUTION_ID")
    sip2_library_name: str = Field(
        default="Bébé Memorial Library", alias="SIP2_LIBRARY_NAME"
    )
    sip2_terminal_password: str = Field(default="", alias="SIP2_TERMINAL_PASSWORD")
    sip2_require_checksum: bool = Field(default=True, alias="SIP2_REQUIRE_CHECKSUM")
    sip2_require_login: bool = Field(default=True, alias="SIP2_REQUIRE_LOGIN")
    sip2_use_tls: bool = Field(default=True, alias="SIP2_USE_TLS")
    sip2_tls_cert: str = Field(default="", alias="SIP2_TLS_CERT")
    sip2_tls_key: str = Field(default="", alias="SIP2_TLS_KEY")
    sip2_connection_timeout: int = Field(default=300, alias="SIP2_CONNECTION_TIMEOUT")
    sip2_max_connections: int = Field(default=100, alias="SIP2_MAX_CONNECTIONS")

    # Search Engine Configuration
    # Postgres full-text search is the default. Elasticsearch is fully optional.
    search_engine: str = Field(
        default="postgres", alias="SEARCH_ENGINE"
    )  # "postgres" (default) or "elasticsearch"
    elasticsearch_url: str = Field(default="", alias="ELASTICSEARCH_URL")
    elasticsearch_index_prefix: str = Field(
        default="lsc_", alias="ELASTICSEARCH_INDEX_PREFIX"
    )
    elasticsearch_enabled: bool = Field(default=False, alias="ELASTICSEARCH_ENABLED")

    # AI / Embedding Services (Semantic Search)
    # Supports OpenAI or any OpenAI-compatible API (e.g. Ollama at http://localhost:11434/v1/embeddings)
    openai_api_key: str = Field(default="", alias="OPENAI_API_KEY")
    embedding_api_url: str = Field(default="https://api.openai.com/v1/embeddings", alias="EMBEDDING_API_URL")
    embedding_model: str = Field(default="text-embedding-3-small", alias="EMBEDDING_MODEL")
    embedding_dimension: int = Field(default=1536, alias="EMBEDDING_DIMENSION")

    # Mapping API (Route Optimization for HomeDelivery Deliveries)
    mapping_provider: str = Field(default="none", alias="MAPPING_PROVIDER")  # none, google_maps, osrm, mapbox
    google_maps_api_key: str = Field(default="", alias="GOOGLE_MAPS_API_KEY")
    google_civic_api_key: str = Field(default="", alias="GOOGLE_CIVIC_API_KEY")
    mapbox_api_key: str = Field(default="", alias="MAPBOX_API_KEY")
    osrm_server_url: str = Field(default="https://router.project-osrm.org", alias="OSRM_SERVER_URL")

    # HomeDelivery Delivery Settings (From time_config.home_delivery)
    home_delivery_default_checkout_days: int = Field(default=28, alias="HOME_DELIVERY_DEFAULT_CHECKOUT_DAYS")
    home_delivery_reminder_days: int = Field(default=1, alias="HOME_DELIVERY_REMINDER_DAYS")
    home_delivery_feedback_delay_hours: int = Field(default=24, alias="HOME_DELIVERY_FEEDBACK_DELAY_HOURS")
    home_delivery_max_items_per_delivery: int = Field(default=10, alias="HOME_DELIVERY_MAX_ITEMS_PER_DELIVERY")
    home_delivery_service_time_minutes: int = Field(default=10, alias="HOME_DELIVERY_SERVICE_TIME_MINUTES")
    home_delivery_average_speed_mph: float = Field(default=25.0, alias="HOME_DELIVERY_AVERAGE_SPEED_MPH")

    # OpenTelemetry Distributed Tracing
    otel_enabled: bool = Field(default=False, alias="OTEL_ENABLED")
    otel_service_name: str = Field(default="lsc-library", alias="OTEL_SERVICE_NAME")
    otel_exporter_otlp_endpoint: str = Field(
        default="http://localhost:4317", alias="OTEL_EXPORTER_OTLP_ENDPOINT"
    )
    otel_exporter_otlp_protocol: str = Field(
        default="grpc", alias="OTEL_EXPORTER_OTLP_PROTOCOL"
    )  # "grpc" or "http/protobuf"
    otel_traces_sample_rate: float = Field(
        default=1.0, alias="OTEL_TRACES_SAMPLE_RATE"
    )  # 1.0 = 100%, 0.1 = 10%
    otel_log_spans: bool = Field(
        default=False, alias="OTEL_LOG_SPANS"
    )  # Export spans to console/logs (useful for dev)

    # Feature Flags - External Services
    # These flags allow disabling expensive or unnecessary services while preserving all data
    # Set to False to disable and free up costs; set to True to re-enable
    overdrive_enabled: bool = Field(default=False, alias="OVERDRIVE_ENABLED")
    hoopla_enabled: bool = Field(default=False, alias="HOOPLA_ENABLED")
    kanopy_enabled: bool = Field(default=False, alias="KANOPY_ENABLED")

    # MetisLib Platform Integration
    metislib_enabled: bool = Field(default=False, alias="METISLIB_ENABLED")
    metislib_base_url: str = Field(default="https://api.metislib.io/v1", alias="METISLIB_BASE_URL")
    metislib_api_key: str = Field(default="", alias="METISLIB_API_KEY")
    metislib_library_id: str = Field(default="lsc", alias="METISLIB_LIBRARY_ID")
    metislib_timeout_seconds: int = Field(default=10, alias="METISLIB_TIMEOUT_SECONDS")
    metislib_patron_hash_secret: str = Field(default="change-me-in-production", alias="METISLIB_PATRON_HASH_SECRET")
    metislib_mock: bool = Field(default=False, alias="METISLIB_MOCK")

    class Config:
        env_file = ".env"
        extra = "ignore"

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        """Validate security settings for production environment."""
        self.validate_pii_encryption()
        if self.is_production:
            if self.debug:
                raise ValueError(
                    "SECURITY: DEBUG mode must not be enabled in production. "
                    "Set DEBUG=false in your environment variables."
                )
            if not self.redis_password and "://:@" not in self.redis_url and ":@" not in self.redis_url:
                import logging
                logging.getLogger(__name__).warning(
                    "SECURITY WARNING: REDIS_PASSWORD is not set in production. "
                    "Redis should require authentication to protect session data "
                    "and token revocation lists."
                )
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a list.

        SECURITY: In production, validates:
        - localhost/127.0.0.1 not included
        - Origins are explicitly configured
        - Wildcard (*) not allowed with credentials
        - HTTPS required for all origins
        - Valid URL format for each origin
        """
        import re

        origins = [
            origin.strip() for origin in self.cors_origins.split(",") if origin.strip()
        ]

        # Block wildcard origins - incompatible with credentials and insecure
        if "*" in origins:
            raise ValueError(
                "CORS wildcard origin '*' is not allowed. "
                "Wildcard origins are incompatible with allow_credentials=True "
                "and pose significant security risks. Use explicit origins instead."
            )

        # URL format validation pattern
        url_pattern = re.compile(
            r"^https?://"  # Protocol
            r"[a-zA-Z0-9]"  # Start with alphanumeric
            r"[a-zA-Z0-9\-\.]*"  # Domain chars
            r"[a-zA-Z0-9]"  # End with alphanumeric
            r"(:\d{1,5})?$"  # Optional port
        )

        for origin in origins:
            # Validate URL format
            if not url_pattern.match(origin):
                raise ValueError(
                    f"CORS origin '{origin}' is not a valid URL format. "
                    "Expected format: https://example.com or http://localhost:3000"
                )

        # Security validation for production
        if self.environment == "production":
            if not origins:
                raise ValueError(
                    "CORS_ORIGINS must be explicitly set in production environment"
                )
            for origin in origins:
                if "localhost" in origin.lower() or "127.0.0.1" in origin:
                    raise ValueError(
                        f"CORS origin '{origin}' contains localhost - not allowed in production"
                    )
                # Require HTTPS in production
                if not origin.startswith("https://"):
                    raise ValueError(
                        f"CORS origin '{origin}' must use HTTPS in production. "
                        "HTTP origins are not secure for production deployments."
                    )

        return origins

    @property
    def normalized_public_api_base_url(self) -> str:
        """Public API base URL with trailing slash removed."""
        return self.public_api_base_url.rstrip("/")

    def learning_certificate_verify_url(self, certificate_number: str) -> str:
        """Build a public verification URL for learning certificates."""
        return urljoin(
            f"{self.normalized_public_api_base_url}/",
            f"api/v1/learning/certificates/{certificate_number}/verify",
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
