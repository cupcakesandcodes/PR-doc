from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # GitHub App
    github_app_id: str = ""
    github_app_private_key_path: str = "./github-app.private-key.pem"
    github_webhook_secret: str = ""

    # Gemini
    gemini_api_key: str = ""

    # Supabase
    supabase_url: str = ""
    supabase_service_role_key: str = ""

    # Redis / Celery
    redis_url: str = "redis://localhost:6379"

    # Sentry
    sentry_dsn: str = ""

    # App
    environment: str = "development"
    frontend_url: str = "http://localhost:3000"


@lru_cache
def get_settings() -> Settings:
    return Settings()
