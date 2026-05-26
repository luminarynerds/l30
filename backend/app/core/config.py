# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from pydantic_settings import BaseSettings
from pydantic import Field, model_validator
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_name: str = "L30 Library"
    debug: bool = Field(default=False, alias="DEBUG")
    frontend_url: str = Field(default="https://l30.org", alias="FRONTEND_URL")
    environment: str = Field(default="development", alias="ENVIRONMENT")
    app_version: str = Field(default="0.1.0", alias="APP_VERSION")

    # Security
    trusted_hosts: str = Field(default="l30.org,localhost", alias="TRUSTED_HOSTS")
    api_docs_enabled: bool = Field(default=False, alias="API_DOCS_ENABLED")

    # Database (REQUIRED - no default for security)
    database_url: str = Field(alias="DATABASE_URL")

    # Rate limiting
    rate_limit_enabled: bool = Field(default=True, alias="RATE_LIMIT_ENABLED")
    rate_limit_fallback_enabled: bool = Field(default=True, alias="RATE_LIMIT_FALLBACK_ENABLED")
    rate_limit_fallback_multiplier: float = Field(default=0.5, alias="RATE_LIMIT_FALLBACK_MULTIPLIER")
    rate_limit_observe_only: bool = Field(default=True, alias="RATE_LIMIT_OBSERVE_ONLY")

    # Redis
    redis_url: str = Field(default="redis://redis:6379/0", alias="REDIS_URL")
    redis_ssl: bool = Field(default=False, alias="REDIS_SSL")
    redis_ssl_cert_reqs: str = Field(default="required", alias="REDIS_SSL_CERT_REQS")
    redis_ssl_ca_certs: str = Field(default="", alias="REDIS_SSL_CA_CERTS")

    # Auth (REQUIRED - no default for security)
    secret_key: str = Field(alias="SECRET_KEY")
    algorithm: str = Field(default="HS256", alias="ALGORITHM")
    access_token_expire_minutes: int = Field(default=15, alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    refresh_token_expire_days: int = Field(default=7, alias="REFRESH_TOKEN_EXPIRE_DAYS")

    # JWT Key Rotation (OPTIONAL - for zero-downtime key rotation)
    jwt_secret_key: str = Field(default="", alias="JWT_SECRET_KEY")  # Primary signing key (overrides secret_key if set)
    jwt_secret_key_previous: str = Field(default="", alias="JWT_SECRET_KEY_PREVIOUS")  # Previous key for grace-period verification
    jwt_key_rotation_grace_hours: int = Field(default=168, alias="JWT_KEY_ROTATION_GRACE_HOURS")  # 7 days

    # Account security
    max_login_attempts: int = Field(default=5, alias="MAX_LOGIN_ATTEMPTS")
    lockout_duration_minutes: int = Field(default=15, alias="LOCKOUT_DURATION_MINUTES")
    password_min_length: int = Field(default=8, alias="PASSWORD_MIN_LENGTH")

    # Cloudflare Turnstile (bot verification on public forms)
    # If unset, verification is fail-open in dev. Production deployments MUST set this.
    turnstile_secret_key: str | None = Field(default=None, alias="CF_TURNSTILE_SECRET")

    # Public records clerk notification (public-form submissions)
    public_records_clerk_email: str | None = Field(default=None, alias="PUBLIC_RECORDS_CLERK_EMAIL")

    # Email (Resend)
    resend_api_key: str = Field(default="", alias="RESEND_API_KEY")
    from_email: str = Field(default="noreply@l30.org", alias="FROM_EMAIL")
    email_daily_send_cap: int = Field(default=500, alias="EMAIL_DAILY_SEND_CAP")
    # Minimum seconds between consecutive Resend API calls from this worker.
    # Resend's docs publish 5 req/s; 0.25s keeps us at 4 req/s with headroom.
    # Set to 0 to disable in-process pacing.
    resend_min_interval_s: float = Field(default=0.25, alias="RESEND_MIN_INTERVAL_S")
    email_alert_threshold: int = Field(default=100, alias="EMAIL_ALERT_THRESHOLD")  # warn at this many sends/hour
    email_dedup_window_hours: int = Field(default=24, alias="EMAIL_DEDUP_WINDOW_HOURS")  # suppress duplicate notifications within this window
    sms_enabled: bool = Field(default=False, alias="SMS_ENABLED")  # gate SMS delivery in NotificationConfig (no provider wired; keep False until one is)

    # OAuth2 providers

    # Temporary card trial
    temporary_card_trial_days: int = Field(default=7, alias="TEMPORARY_CARD_TRIAL_DAYS")

    # Monitoring & Logging
    sentry_dsn: str = Field(default="", alias="SENTRY_DSN")
    sentry_environment: str = Field(default="development", alias="SENTRY_ENVIRONMENT")
    sentry_traces_sample_rate: float = Field(default=1.0, alias="SENTRY_TRACES_SAMPLE_RATE")
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    log_format: str = Field(default="json", alias="LOG_FORMAT")  # "json" or "text"

    # CORS
    cors_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000,https://l30.org",
        alias="CORS_ORIGINS"
    )

    # Scheduler settings (From time_config and financial_config)
    scheduler_enabled: bool = Field(default=True, alias="SCHEDULER_ENABLED")
    scheduler_timezone: str = Field(default="UTC", alias="SCHEDULER_TIMEZONE")
    library_timezone: str = Field(default="America/New_York", alias="LIBRARY_TIMEZONE")
    overdue_notice_interval_days: int = Field(
        default=7, alias="OVERDUE_NOTICE_INTERVAL_DAYS"
    )
    hold_expiry_days: int = Field(default=7, alias="HOLD_EXPIRY_DAYS")
    overdue_fine_per_day: str = Field(default="0.25", alias="OVERDUE_FINE_PER_DAY")

    # Cache Warming
    cache_warming_enabled: bool = Field(default=True, alias="CACHE_WARMING_ENABLED")
    cache_refresh_interval_minutes: int = Field(default=30, alias="CACHE_REFRESH_INTERVAL_MINUTES")

    # Scheduler Job Store
    scheduler_job_store: str = Field(default="memory", alias="SCHEDULER_JOB_STORE")
    scheduler_retry_enabled: bool = Field(default=True, alias="SCHEDULER_RETRY_ENABLED")
    scheduler_retry_max_attempts: int = Field(default=3, alias="SCHEDULER_RETRY_MAX_ATTEMPTS")
    scheduler_retry_initial_delay: float = Field(default=2.0, alias="SCHEDULER_RETRY_INITIAL_DELAY")
    scheduler_retry_max_delay: float = Field(default=300.0, alias="SCHEDULER_RETRY_MAX_DELAY")

    # EDI
    edi_polling_enabled: bool = Field(default=False, alias="EDI_POLLING_ENABLED")

    # Job Alerting
    job_alert_enabled: bool = Field(default=True, alias="JOB_ALERT_ENABLED")
    job_alert_email: str = Field(default="", alias="JOB_ALERT_EMAIL")
    job_alert_warning_threshold: float = Field(default=5.0, alias="JOB_ALERT_WARNING_THRESHOLD")
    job_alert_critical_threshold: float = Field(default=15.0, alias="JOB_ALERT_CRITICAL_THRESHOLD")
    job_log_retention_days: int = Field(default=90, alias="JOB_LOG_RETENTION_DAYS")

    # Public Computers — automation
    # Both jobs default OFF; turn on per-branch after verifying behavior.
    computers_auto_no_show_enabled: bool = Field(default=False, alias="COMPUTERS_AUTO_NO_SHOW_ENABLED")
    computers_auto_no_show_grace_minutes: int = Field(default=10, alias="COMPUTERS_AUTO_NO_SHOW_GRACE_MINUTES")
    computers_auto_logout_enabled: bool = Field(default=False, alias="COMPUTERS_AUTO_LOGOUT_ENABLED")

    # Endpoint Tracking & Monitoring
    enable_endpoint_tracking: bool = Field(default=True, alias="ENABLE_ENDPOINT_TRACKING")
    enable_memory_profiling: bool = Field(default=False, alias="ENABLE_MEMORY_PROFILING")
    memory_profile_sample_rate: float = Field(default=1.0, alias="MEMORY_PROFILE_SAMPLE_RATE")

    # Lost Item Detection
    lost_item_threshold_days: int = Field(default=30, alias="LOST_ITEM_THRESHOLD_DAYS")
    lost_item_default_replacement_cost: float = Field(default=25.00, alias="LOST_ITEM_DEFAULT_REPLACEMENT_COST")
    lost_item_processing_fee: float = Field(default=5.00, alias="LOST_ITEM_PROCESSING_FEE")
    auto_convert_overdue_to_lost: bool = Field(default=True, alias="AUTO_CONVERT_OVERDUE_TO_LOST")
    found_item_credit_percentage: float = Field(default=100.0, alias="FOUND_ITEM_CREDIT_PERCENTAGE")
    found_item_grace_period_days: int = Field(default=365, alias="FOUND_ITEM_GRACE_PERIOD_DAYS")
    claims_returned_review_days: int = Field(default=30, alias="CLAIMS_RETURNED_REVIEW_DAYS")
    max_claims_per_patron_year: int = Field(default=3, alias="MAX_CLAIMS_PER_PATRON_YEAR")

    # Damage charge percentages (of replacement cost)
    minor_damage_charge_pct: float = Field(default=0.0, alias="MINOR_DAMAGE_CHARGE_PCT")
    moderate_damage_charge_pct: float = Field(default=25.0, alias="MODERATE_DAMAGE_CHARGE_PCT")
    severe_damage_charge_pct: float = Field(default=50.0, alias="SEVERE_DAMAGE_CHARGE_PCT")
    total_loss_damage_charge_pct: float = Field(default=100.0, alias="TOTAL_LOSS_DAMAGE_CHARGE_PCT")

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
    sip2_institution_id: str = Field(default="L30", alias="SIP2_INSTITUTION_ID")
    sip2_library_name: str = Field(default="My Library", alias="SIP2_LIBRARY_NAME")
    sip2_terminal_password: str = Field(default="", alias="SIP2_TERMINAL_PASSWORD")
    sip2_require_checksum: bool = Field(default=True, alias="SIP2_REQUIRE_CHECKSUM")
    sip2_require_login: bool = Field(default=True, alias="SIP2_REQUIRE_LOGIN")
    sip2_use_tls: bool = Field(default=True, alias="SIP2_USE_TLS")
    sip2_tls_cert: str = Field(default="", alias="SIP2_TLS_CERT")
    sip2_tls_key: str = Field(default="", alias="SIP2_TLS_KEY")
    sip2_connection_timeout: int = Field(default=300, alias="SIP2_CONNECTION_TIMEOUT")
    sip2_max_connections: int = Field(default=100, alias="SIP2_MAX_CONNECTIONS")

    # Search Engine Configuration
    search_engine: str = Field(default="postgres", alias="SEARCH_ENGINE")
    elasticsearch_url: str = Field(default="", alias="ELASTICSEARCH_URL")
    elasticsearch_index_prefix: str = Field(default="lsc_", alias="ELASTICSEARCH_INDEX_PREFIX")
    elasticsearch_enabled: bool = Field(default=False, alias="ELASTICSEARCH_ENABLED")

    # PostgreSQL FTS tunables. Changing search_text_config requires rebuilding
    # the search_tsv generated column (see migration search_tsv_generated_001).
    search_text_config: str = Field(default="english", alias="SEARCH_TEXT_CONFIG")
    # pg_trgm similarity threshold (0.0-1.0). Lower = more recall, more noise.
    search_trigram_threshold: float = Field(default=0.15, alias="SEARCH_TRIGRAM_THRESHOLD")
    # ts_rank_cd normalization flag. Bit-OR of: 1=log(doc-length), 2=doc-length,
    # 4=mean harmonic distance, 8=unique-words, 16=log(unique+1), 32=rank/(rank+1).
    # 32 alone keeps scores in [0,1); 1|32 also penalises very long docs.
    search_ts_rank_normalization: int = Field(default=32, alias="SEARCH_TS_RANK_NORMALIZATION")
    # Reciprocal-rank-fusion constant. 60 is the published default; raise to
    # flatten contributions from top ranks, lower to amplify them.
    search_rrf_k: int = Field(default=60, alias="SEARCH_RRF_K")
    # Below this length, queries skip FTS and go straight to trigram.
    search_fts_min_query_length: int = Field(default=3, alias="SEARCH_FTS_MIN_QUERY_LENGTH")

    # Catalog cross-encoder reranker. Disabled by default until the model is
    # baked into the image and a per-library latency budget is verified.
    # When disabled, the ?rerank=true query param silently no-ops so we can
    # ship the UI affordance ahead of the model rollout.
    catalog_rerank_enabled: bool = Field(default=False, alias="CATALOG_RERANK_ENABLED")
    # How many FTS hits to feed the cross-encoder. ~50 is the sweet spot on
    # CPU: enough to catch a mis-ranked title 3 pages deep, few enough to
    # finish under the 1.5s latency budget per query.
    catalog_rerank_top_n_candidates: int = Field(default=50, alias="CATALOG_RERANK_TOP_N_CANDIDATES")
    # Baked-image path. Overridable for dev so a host-side checkout can be
    # mounted in without rebuilding the image.
    catalog_rerank_model_path: str = Field(
        default="/app/models/bge-reranker-v2-m3",
        alias="CATALOG_RERANK_MODEL_PATH",
    )
    # Soft latency budget for the reranker. Currently only consumed by
    # alerting and ops dashboards -- the reranker itself does not enforce
    # a per-request timeout (open question in the plan).
    catalog_rerank_latency_budget_ms: int = Field(default=1500, alias="CATALOG_RERANK_LATENCY_BUDGET_MS")

    # AI / Embedding Services
    ollama_base_url: str = Field(default="http://localhost:11434", alias="OLLAMA_BASE_URL")

    # Vetting Pipeline — External Services
    copyleaks_api_key: str = Field(default="", alias="COPYLEAKS_API_KEY")
    copyleaks_email: str = Field(default="", alias="COPYLEAKS_EMAIL")
    copyleaks_base_url: str = Field(default="https://id.copyleaks.com", alias="COPYLEAKS_BASE_URL")
    tineye_api_key: str = Field(default="", alias="TINEYE_API_KEY")
    tineye_base_url: str = Field(default="https://api.tineye.com/rest", alias="TINEYE_BASE_URL")

    # Vetting Pipeline — Thresholds
    vetting_plagiarism_green: int = Field(default=15, alias="VETTING_PLAGIARISM_GREEN")
    vetting_plagiarism_red: int = Field(default=50, alias="VETTING_PLAGIARISM_RED")
    vetting_content_score_green: int = Field(default=70, alias="VETTING_CONTENT_SCORE_GREEN")
    vetting_content_score_red: int = Field(default=40, alias="VETTING_CONTENT_SCORE_RED")
    vetting_accessibility_green: int = Field(default=60, alias="VETTING_ACCESSIBILITY_GREEN")
    vetting_dedup_threshold: float = Field(default=0.90, alias="VETTING_DEDUP_THRESHOLD")

    # OCLC Submission Queue
    oclc_enabled: bool = Field(default=False, alias="OCLC_ENABLED")
    oclc_symbol: str = Field(default="", alias="OCLC_SYMBOL")

    openai_api_key: str = Field(default="", alias="OPENAI_API_KEY")
    embedding_api_url: str = Field(default="https://api.openai.com/v1/embeddings", alias="EMBEDDING_API_URL")
    embedding_model: str = Field(default="text-embedding-3-small", alias="EMBEDDING_MODEL")
    embedding_dimension: int = Field(default=1536, alias="EMBEDDING_DIMENSION")

    # Mapping API
    mapping_provider: str = Field(default="none", alias="MAPPING_PROVIDER")
    google_maps_api_key: str = Field(default="", alias="GOOGLE_MAPS_API_KEY")
    mapbox_api_key: str = Field(default="", alias="MAPBOX_API_KEY")
    osrm_server_url: str = Field(default="https://router.project-osrm.org", alias="OSRM_SERVER_URL")

    # HomeDelivery Settings
    home_delivery_default_checkout_days: int = Field(default=28, alias="HOME_DELIVERY_DEFAULT_CHECKOUT_DAYS")
    home_delivery_reminder_days: int = Field(default=1, alias="HOME_DELIVERY_REMINDER_DAYS")
    home_delivery_feedback_delay_hours: int = Field(default=24, alias="HOME_DELIVERY_FEEDBACK_DELAY_HOURS")
    home_delivery_max_items_per_delivery: int = Field(default=10, alias="HOME_DELIVERY_MAX_ITEMS_PER_DELIVERY")
    home_delivery_service_time_minutes: int = Field(default=10, alias="HOME_DELIVERY_SERVICE_TIME_MINUTES")
    home_delivery_average_speed_mph: float = Field(default=25.0, alias="HOME_DELIVERY_AVERAGE_SPEED_MPH")

    # OpenTelemetry Distributed Tracing
    otel_enabled: bool = Field(default=False, alias="OTEL_ENABLED")
    otel_service_name: str = Field(default="l30-library", alias="OTEL_SERVICE_NAME")
    otel_exporter_otlp_endpoint: str = Field(default="http://localhost:4317", alias="OTEL_EXPORTER_OTLP_ENDPOINT")
    otel_exporter_otlp_protocol: str = Field(default="grpc", alias="OTEL_EXPORTER_OTLP_PROTOCOL")
    otel_traces_sample_rate: float = Field(default=1.0, alias="OTEL_TRACES_SAMPLE_RATE")
    otel_log_spans: bool = Field(default=False, alias="OTEL_LOG_SPANS")

    # Feature Flags - External Services
    # These flags allow disabling expensive or unnecessary services while preserving all data
    # Palace Project (open-source library ebook/audiobook platform)
    palace_enabled: bool = Field(default=True, alias="PALACE_ENABLED")
    palace_base_url: str = Field(
        default="https://circulation.thepalaceproject.org",
        alias="PALACE_BASE_URL",
    )
    palace_library_id: str = Field(default="", alias="PALACE_LIBRARY_ID")
    palace_api_key: str = Field(default="", alias="PALACE_API_KEY")

    # Storage
    storage_backend: str = Field(default="local", alias="STORAGE_BACKEND")
    storage_local_path: str = Field(default="/app/uploads", alias="STORAGE_LOCAL_PATH")

    # Database Pool
    db_pool_size: int = Field(default=10, alias="DB_POOL_SIZE")
    db_max_overflow: int = Field(default=15, alias="DB_MAX_OVERFLOW")
    db_pool_timeout: int = Field(default=30, alias="DB_POOL_TIMEOUT")
    db_pool_recycle: int = Field(default=1800, alias="DB_POOL_RECYCLE")
    database_require_ssl: bool = Field(default=False, alias="DATABASE_REQUIRE_SSL")

    # MetisLib Platform Integration
    metislib_enabled: bool = Field(default=False, alias="METISLIB_ENABLED")
    metislib_mock: bool = Field(default=True, alias="METISLIB_MOCK")
    metislib_base_url: str = Field(default="http://localhost:8803", alias="METISLIB_BASE_URL")
    metislib_api_key: str = Field(default="", alias="METISLIB_API_KEY")
    metislib_library_id: str = Field(default="", alias="METISLIB_LIBRARY_ID")
    metislib_timeout_seconds: int = Field(default=10, alias="METISLIB_TIMEOUT_SECONDS")
    metislib_public_url: str = Field(default="https://metislib.org", alias="METISLIB_PUBLIC_URL")

    # Watermark / Social DRM
    watermark_enabled: bool = Field(default=False, alias="WATERMARK_ENABLED")
    watermark_secret_salt: str = Field(default="change-me-watermark-salt", alias="WATERMARK_SECRET_SALT")
    watermark_pdf_visible: bool = Field(default=False, alias="WATERMARK_PDF_VISIBLE")
    library_id: str = Field(default="", alias="LIBRARY_ID")
    library_name: str = Field(default="My Library", alias="LIBRARY_NAME")

    # Library identity & contact (used by services that emit URLs/emails/RDF)
    library_website: str = Field(default="https://l30.org", alias="LIBRARY_WEBSITE")
    library_email: str = Field(default="library@l30.org", alias="LIBRARY_EMAIL")
    board_email: str = Field(default="board@l30.org", alias="BOARD_EMAIL")
    support_email: str = Field(default="support@l30.org", alias="SUPPORT_EMAIL")
    genealogy_email: str = Field(default="genealogy@l30.org", alias="GENEALOGY_EMAIL")
    bibframe_base_uri: str = Field(default="https://l30.org", alias="BIBFRAME_BASE_URI")
    schema_org_base_url: str = Field(default="https://l30.org", alias="SCHEMA_ORG_BASE_URL")
    library_user_agent: str = Field(default="L30Library/1.0 (library@l30.org)", alias="LIBRARY_USER_AGENT")
    docs_url: str = Field(default="https://l30.org/docs", alias="DOCS_URL")
    twitter_handle: str = Field(default="", alias="TWITTER_HANDLE")
    facebook_handle: str = Field(default="", alias="FACEBOOK_HANDLE")
    library_address: str = Field(default="", alias="LIBRARY_ADDRESS")
    library_city_state_zip: str = Field(default="", alias="LIBRARY_CITY_STATE_ZIP")
    library_phone: str = Field(default="", alias="LIBRARY_PHONE")
    library_service_area: str = Field(default="", alias="LIBRARY_SERVICE_AREA")
    library_latitude: float = Field(default=0.0, alias="LIBRARY_LATITUDE")
    library_longitude: float = Field(default=0.0, alias="LIBRARY_LONGITUDE")
    letsencrypt_cert_path: str = Field(default="/etc/letsencrypt/live/l30.org/fullchain.pem", alias="LETSENCRYPT_CERT_PATH")
    external_cert_domain: str = Field(default="l30.org", alias="EXTERNAL_CERT_DOMAIN")

    # Print-on-Demand (Lulu Direct)
    lulu_sandbox: bool = Field(default=True, alias="LULU_SANDBOX")
    lulu_client_key: str = Field(default="", alias="LULU_CLIENT_KEY")
    lulu_client_secret: str = Field(default="", alias="LULU_CLIENT_SECRET")
    lulu_webhook_secret: str = Field(default="", alias="LULU_WEBHOOK_SECRET")
    stripe_pod_webhook_secret: str = Field(default="", alias="STRIPE_POD_WEBHOOK_SECRET")

    # Stripe - Overflow Purchases
    stripe_secret_key: str = Field(default="", alias="STRIPE_SECRET_KEY")
    stripe_publishable_key: str = Field(default="", alias="STRIPE_PUBLISHABLE_KEY")
    stripe_overflow_webhook_secret: str = Field(default="", alias="STRIPE_OVERFLOW_WEBHOOK_SECRET")
    overflow_purchase_enabled: bool = Field(default=False, alias="OVERFLOW_PURCHASE_ENABLED")
    overflow_purchase_price_cents: int = Field(default=1499, alias="OVERFLOW_PURCHASE_PRICE_CENTS")
    library_kickback_percent: int = Field(default=15, alias="LIBRARY_KICKBACK_PERCENT")

    # DMCA
    dmca_agent_email: str = Field(default="", alias="DMCA_AGENT_EMAIL")
    dmca_strike_threshold: int = Field(default=3, alias="DMCA_STRIKE_THRESHOLD")

    # PII Encryption
    # Default is True in production (ENVIRONMENT=production) for data protection at rest
    # Can be explicitly disabled by setting PII_ENCRYPTION_ENABLED=false
    pii_encryption_enabled: bool = Field(default=True, alias="PII_ENCRYPTION_ENABLED")
    pii_encryption_key: str = Field(default="", alias="PII_ENCRYPTION_KEY")
    pii_encryption_key_previous: str = Field(default="", alias="PII_ENCRYPTION_KEY_PREVIOUS")

    # Audit Logging
    # Immutable audit log for security-critical events (logins, payments, permission changes)
    audit_log_enabled: bool = Field(default=True, alias="AUDIT_LOG_ENABLED")
    audit_log_path: str = Field(default="/var/log/l30/audit.log", alias="AUDIT_LOG_PATH")
    audit_log_signing_key: str = Field(default="", alias="AUDIT_LOG_SIGNING_KEY")

    # Identity Verification
    evidence_encryption_key: str = Field(default="", alias="EVIDENCE_ENCRYPTION_KEY")

    # Download Tracking
    download_ip_hash_salt: str = Field(default="change-me-download-salt", alias="DOWNLOAD_IP_HASH_SALT")
    download_retention_days: int = Field(default=90, alias="DOWNLOAD_RETENTION_DAYS")

    # Event Registration / Attendance Retention
    # Conservative defaults; staff can override via env. By default we
    # anonymize (rather than delete) so per-event aggregate counts stay stable.
    event_registration_retention_days: int = Field(
        default=365, alias="EVENT_REGISTRATION_RETENTION_DAYS"
    )
    attendance_record_retention_days: int = Field(
        default=730, alias="ATTENDANCE_RECORD_RETENTION_DAYS"
    )
    retention_anonymize_instead_of_delete: bool = Field(
        default=True, alias="RETENTION_ANONYMIZE"
    )

    # Accessibility (Ace by DAISY)
    ace_binary_path: str = Field(default="npx", alias="ACE_BINARY_PATH")
    ace_timeout_seconds: int = Field(default=120, alias="ACE_TIMEOUT_SECONDS")

    # CourtListener API (bankruptcy filing data)
    courtlistener_api_token: str = Field(default="", alias="COURTLISTENER_API_TOKEN")

    # Umami analytics (website analytics proxy)
    umami_url: str = Field(default="", alias="UMAMI_URL")
    umami_username: str = Field(default="", alias="UMAMI_USERNAME")
    umami_password: str = Field(default="", alias="UMAMI_PASS")
    umami_website_id: str = Field(default="", alias="UMAMI_WEBSITE_ID")


    # Distributable packaging
    l30_version: str = Field(default="0.0.0-dev", alias="L30_VERSION")
    demo_public: bool = Field(default=False, alias="DEMO_PUBLIC")
    update_check: bool = Field(default=True, alias="UPDATE_CHECK")

    # ============ librarian-agent KB service ============
    # When base_url is empty, all emit/search calls are silently skipped
    # (dev/test default). API key header is omitted when api_key is empty.
    librarian_agent_base_url: str = Field(default="", alias="LIBRARIAN_AGENT_BASE_URL")
    librarian_agent_library_slug: str = Field(default="l30", alias="LIBRARIAN_AGENT_LIBRARY_SLUG")
    librarian_agent_api_key: str = Field(default="", alias="LIBRARIAN_AGENT_API_KEY")

    # Parent resource guide -- verification trail
    # Threshold above which an item is rendered as "stale" in the UI and
    # auto-styled with the rose-tinted card border. v1 is a single global
    # setting; spec Open Question 1 contemplates per-section thresholds
    # in v2.
    parent_resource_stale_after_months: int = Field(
        default=6, alias="PARENT_RESOURCE_STALE_AFTER_MONTHS"
    )

    class Config:
        env_file = (".env", "/secrets/.env.generated")
        extra = "ignore"

    @model_validator(mode="after")
    def validate_pii_encryption_config(self) -> "Settings":
        """
        Validate that PII encryption is properly configured.

        If PII_ENCRYPTION_ENABLED is True but PII_ENCRYPTION_KEY is not set,
        raise an error to prevent silent data loss or misconfiguration.

        This allows graceful degradation for development environments while
        enforcing security in production.
        """
        if self.pii_encryption_enabled and not self.pii_encryption_key:
            raise ValueError(
                "PII_ENCRYPTION_KEY must be set when PII_ENCRYPTION_ENABLED=true. "
                "This prevents silent data loss and ensures patron data protection. "
                "\n\nTo fix this:\n"
                "1. Generate a key: python -c \"from cryptography.fernet import Fernet; "
                "print(Fernet.generate_key().decode())\"\n"
                "2. Set PII_ENCRYPTION_KEY in your environment or .env file\n"
                "3. Or disable encryption explicitly by setting PII_ENCRYPTION_ENABLED=false "
                "(not recommended for production)"
            )

        # Validate that previous key (if set) is a valid Fernet key
        if self.pii_encryption_key_previous:
            try:
                from cryptography.fernet import Fernet
                Fernet(self.pii_encryption_key_previous.encode())
            except Exception as e:
                raise ValueError(
                    f"PII_ENCRYPTION_KEY_PREVIOUS is not a valid Fernet key: {e}"
                )

        # Validate that current key (if set) is a valid Fernet key
        if self.pii_encryption_enabled and self.pii_encryption_key:
            try:
                from cryptography.fernet import Fernet
                Fernet(self.pii_encryption_key.encode())
            except Exception as e:
                raise ValueError(
                    f"PII_ENCRYPTION_KEY is not a valid Fernet key: {e}"
                )


        # Validate security salts are not defaults in production
        if self.environment == "production":
            if self.watermark_secret_salt == "change-me-watermark-salt":
                raise ValueError(
                    "WATERMARK_SECRET_SALT must be changed from default in production. "
                    'Generate with: python -c "import secrets; print(secrets.token_urlsafe(32))"'
                )
            if self.download_ip_hash_salt == "change-me-download-salt":
                raise ValueError(
                    "DOWNLOAD_IP_HASH_SALT must be changed from default in production. "
                    'Generate with: python -c "import secrets; print(secrets.token_urlsafe(32))"'
                )
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a list"""
        return [origin.strip() for origin in self.cors_origins.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
