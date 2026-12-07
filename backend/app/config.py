from functools import lru_cache
from pathlib import Path
from urllib.parse import urlparse
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]
DEFAULT_DB_PATH = (BACKEND_DIR / "data" / "careerai.db").as_posix()
DEV_FALLBACK_SECRET = "careerai-dev-secret-change-in-production-2026"


class Settings(BaseSettings):
    APP_NAME: str = "CareerAI — AI-Powered Academic & Career Guidance System"
    ENVIRONMENT: str = "development"  # "development" | "production"
    ALLOW_DEMO_MODE: bool = True
    DATABASE_URL: str = f"sqlite:///{DEFAULT_DB_PATH}"
    JWT_SECRET: str = DEV_FALLBACK_SECRET
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRY_HOURS: int = 168
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    MODEL_VERSION: str = "rf-v2.1"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    ADMIN_BOOTSTRAP_EMAIL: str = "admin@guidance.edu"
    ADMIN_BOOTSTRAP_PASSWORD: str = ""
    BACKUP_DIR: str = ""
    ALLOW_UNVERIFIED_PASSWORD_RESET: bool = False
    TRUSTED_PROXY_IPS: str = "127.0.0.1,::1"
    ALLOWED_HOSTS: str = ""
    ENABLE_HSTS: bool = True
    LOG_FORMAT: str = "standard"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def demo_enabled(self) -> bool:
        return (not self.is_production) and self.ALLOW_DEMO_MODE

    @property
    def unverified_password_reset_enabled(self) -> bool:
        return (
            not self.is_production
            and self.ENVIRONMENT.strip().lower() in ("development", "test")
            and self.ALLOW_UNVERIFIED_PASSWORD_RESET
        )

    @property
    def trusted_proxy_list(self) -> list[str]:
        return [p.strip() for p in self.TRUSTED_PROXY_IPS.split(",") if p.strip()]

    @property
    def allowed_hosts_list(self) -> list[str]:
        explicit = [h.strip() for h in self.ALLOWED_HOSTS.split(",") if h.strip()]
        if explicit:
            return explicit
        if self.is_production:
            derived = []
            for origin in self.CORS_ORIGINS.split(","):
                host = urlparse(origin.strip()).hostname
                if host and host not in derived:
                    derived.append(host)
            for fallback in ("localhost", "127.0.0.1"):
                if fallback not in derived:
                    derived.append(fallback)
            return derived
        return ["*"]

    @property
    def effective_database_url(self) -> str:
        url = self.DATABASE_URL.strip()
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    def validate_production_safety(self) -> None:
        if not self.is_production:
            return
        if (
            not self.JWT_SECRET
            or len(self.JWT_SECRET.strip()) < 32
            or self.JWT_SECRET.strip() == DEV_FALLBACK_SECRET
            or "change-this" in self.JWT_SECRET.lower()
        ):
            raise RuntimeError("Production startup refused: JWT_SECRET must be a strong >=32 character secret.")
        origins = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        if not origins or "*" in origins:
            raise RuntimeError("Production startup refused: CORS_ORIGINS must specify explicit origins without '*'.")
        if self.ALLOW_DEMO_MODE:
            raise RuntimeError("Production startup refused: ALLOW_DEMO_MODE must be false in production.")
        if self.ALLOW_UNVERIFIED_PASSWORD_RESET:
            raise RuntimeError("Production startup refused: ALLOW_UNVERIFIED_PASSWORD_RESET must be false in production.")
        explicit_hosts = [h.strip() for h in self.ALLOWED_HOSTS.split(",") if h.strip()]
        if "*" in explicit_hosts:
            raise RuntimeError("Production startup refused: ALLOWED_HOSTS must not contain '*'.")


@lru_cache
def get_settings() -> Settings:
    return Settings()
