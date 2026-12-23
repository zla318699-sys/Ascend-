"""Runtime settings. Everything comes from the environment; nothing secret has a default."""

from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="ASCEND_", env_file=REPO_ROOT / ".env", extra="ignore")

    env: Literal["dev", "test", "prod"] = "dev"
    # The app role must not own tables and must not bypass row level security.
    database_url: str = ""
    # Used by Alembic and the backup scripts only.
    owner_database_url: str = ""
    secret_key: SecretStr = SecretStr("")
    public_url: str = "http://localhost:5173"
    trusted_origins: list[str] = Field(default_factory=list)
    data_dir: Path = REPO_ROOT / ".data"
    web_dist: Path = REPO_ROOT / "apps" / "web" / "dist"

    session_idle_days: int = 7
    session_absolute_days: int = 30
    argon2_memory_kib: int = 47_104
    argon2_time_cost: int = 2

    rate_limits: bool = True
    max_upload_mb: int = 60
    max_pages: int = 1_200
    # Heavy local work (OCR, embeddings) waits until this much memory is free.
    min_free_ram_gb: float = 1.5
    ocr_enabled: bool = True
    embeddings: Literal["off", "local"] = "off"
    run_worker: bool = True

    # AI is optional. A provider is used only when its key is present and the
    # owner has accepted its free-tier terms by naming it here.
    ai_providers: list[str] = Field(default_factory=list)
    # Other model names for a service, for example {"ollama": ["gemma3:4b"]}.
    ai_models: dict[str, list[str]] = Field(default_factory=dict)
    ai_timeout_seconds: float = 40.0
    # Some free tiers may use what is sent to improve their models. Off means
    # such services are refused, even when they are named above.
    ai_allow_training: bool = False

    # n8n is optional and disabled until a shared secret exists.
    n8n_secret: SecretStr = SecretStr("")
    n8n_webhook_url: str = ""

    google_client_id: str = ""
    google_client_secret: SecretStr = SecretStr("")

    @model_validator(mode="after")
    def _check(self) -> Settings:
        if self.env == "prod":
            missing = [n for n in ("database_url", "public_url") if not getattr(self, n)]
            if len(self.secret_key.get_secret_value()) < 32:
                missing.append("secret_key (32+ characters)")
            if not self.public_url.startswith("https://"):
                missing.append("public_url (https)")
            if missing:
                raise ValueError("Missing production settings: " + ", ".join(missing))
        elif not self.secret_key.get_secret_value():
            # Development sessions survive because tokens are random; only CSRF values rotate.
            object.__setattr__(self, "secret_key", SecretStr(secrets.token_urlsafe(48)))
        return self

    @property
    def cookie_secure(self) -> bool:
        return self.public_url.startswith("https://")

    @property
    def cookie_name(self) -> str:
        return "__Host-ascend" if self.cookie_secure else "ascend_session"

    @property
    def origins(self) -> set[str]:
        return {self.public_url.rstrip("/"), *[o.rstrip("/") for o in self.trusted_origins]}


@lru_cache
def get_settings() -> Settings:
    return Settings()
