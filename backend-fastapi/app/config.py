import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    mysql_host: str = os.getenv("MYSQL_HOST", "127.0.0.1")
    mysql_port: int = int(os.getenv("MYSQL_PORT", "3306"))
    mysql_user: str = os.getenv("MYSQL_USER", "atheer_user")
    mysql_password: str = os.getenv("MYSQL_PASSWORD", "")
    mysql_database: str = os.getenv("MYSQL_DATABASE", "atheer_db")
    auth_secret: str = os.getenv("ATHEER_AUTH_SECRET", "change-me-in-production")
    token_ttl_seconds: int = int(os.getenv("ATHEER_TOKEN_TTL_SECONDS", "604800"))
    demo_password: str = os.getenv("ATHEER_DEMO_PASSWORD", "AtheerDemo2026!")
    cors_origins: tuple[str, ...] = tuple(
        o.strip()
        for o in os.getenv("CORS_ORIGINS", "*").split(",")
        if o.strip()
    )

    @property
    def sqlalchemy_database_url(self) -> str:
        override = os.getenv("DATABASE_URL")
        if override:
            return override
        return (
            f"mysql+pymysql://{self.mysql_user}:{self.mysql_password}"
            f"@{self.mysql_host}:{self.mysql_port}/{self.mysql_database}?charset=utf8mb4"
        )


settings = Settings()
