from pydantic_settings import BaseSettings
from pydantic import Field
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_name: str = "LSC Library"
    debug: bool = Field(default=False, alias="DEBUG")
    frontend_url: str = Field(default="https://littleschitt.com", alias="FRONTEND_URL")
    environment: str = Field(default="development", alias="ENVIRONMENT")
    app_version: str = Field(default="0.1.0", alias="APP_VERSION")

    # Database (REQUIRED - no default for security)
    database_url: str = Field(alias="DATABASE_URL")

    # Redis
    redis_url: str = Field(default="redis://redis:6379/0", alias="REDIS_URL")

    # Auth (REQUIRED - no default for security)
    secret_key: str = Field(alias="SECRET_KEY")
    algorithm: str = Field(default="HS256", alias="ALGORITHM")
    access_token_expire_minutes: int = Field(default=15, alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    refresh_token_expire_days: int = Field(default=7, alias="REFRESH_TOKEN_EXPIRE_DAYS")

    # Account security
    max_login_attempts: int = Field(default=5, alias="MAX_LOGIN_ATTEMPTS")
    lockout_duration_minutes: int = Field(default=15, alias="LOCKOUT_DURATION_MINUTES")
    password_min_length: int = Field(default=8, alias="PASSWORD_MIN_LENGTH")

    # Email (SendGrid)
    sendgrid_api_key: str = Field(default="", alias="SENDGRID_API_KEY")
    from_email: str = Field(default="noreply@littleschitt.com", alias="FROM_EMAIL")

    # Monitoring & Logging
    sentry_dsn: str = Field(default="", alias="SENTRY_DSN")
    sentry_environment: str = Field(default="development", alias="SENTRY_ENVIRONMENT")
    sentry_traces_sample_rate: float = Field(default=1.0, alias="SENTRY_TRACES_SAMPLE_RATE")
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    log_format: str = Field(default="json", alias="LOG_FORMAT")  # "json" or "text"

    # CORS
    cors_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000,https://littleschitt.com",
        alias="CORS_ORIGINS"
    )

    # MetisLib Integration
    metislib_enabled: bool = Field(default=False, alias="METISLIB_ENABLED")
    metislib_mock: bool = Field(default=True, alias="METISLIB_MOCK")
    metislib_base_url: str = Field(default="http://localhost:8803", alias="METISLIB_BASE_URL")
    metislib_api_key: str = Field(default="", alias="METISLIB_API_KEY")
    metislib_library_id: str = Field(default="", alias="METISLIB_LIBRARY_ID")
    metislib_timeout_seconds: int = Field(default=10, alias="METISLIB_TIMEOUT_SECONDS")

    class Config:
        env_file = ".env"
        extra = "ignore"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a list"""
        return [origin.strip() for origin in self.cors_origins.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
