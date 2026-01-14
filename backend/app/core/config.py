from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_name: str = "LSC Library"
    debug: bool = False
    frontend_url: str = "https://littleschitt.com"
    
    # Database
    database_url: str = "postgresql+asyncpg://lsc:lsc_dev_pwd@database:5432/lsc_library"
    
    # Redis
    redis_url: str = "redis://redis:6379/0"
    
    # Auth
    secret_key: str = "dev-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15  # Short-lived access tokens
    refresh_token_expire_days: int = 7
    
    # Account security
    max_login_attempts: int = 5
    lockout_duration_minutes: int = 15
    password_min_length: int = 8
    
    # Email (SendGrid)
    sendgrid_api_key: str = ""
    from_email: str = "noreply@littleschitt.com"
    
    # CORS
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000", "https://littleschitt.com"]

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()
