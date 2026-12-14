"""Environment-backed application settings."""

from dataclasses import dataclass
import os


@dataclass(frozen=True)
class Settings:
    bot_token: str
    admin_chat_id: str
    environment: str
    app_name: str

    @property
    def telegram_configured(self) -> bool:
        return bool(self.bot_token and self.admin_chat_id)


def get_settings() -> Settings:
    return Settings(
        bot_token=os.getenv("BOT_TOKEN", "").strip(),
        admin_chat_id=os.getenv("ADMIN_CHAT_ID", "").strip(),
        environment=os.getenv("ENVIRONMENT", "development").strip().lower(),
        app_name=os.getenv("APP_NAME", "Our Love Story").strip() or "Our Love Story",
    )
