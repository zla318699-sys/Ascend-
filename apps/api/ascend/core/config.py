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

    # For a host whose disk does not last: files are kept in a private bucket at Supabase Storage. Its address, for
    # example https://<project>.supabase.co/storage/v1, the project's public key, and the key the bucket opens for.
    bucket_url: str = ""
    bucket_public_key: str = ""
    bucket_key: SecretStr = SecretStr("")
    bucket_name: str = "ascend"

    # When set, signing up needs it. A server that is on the internet does not start without one, unless it says
    # that everybody may sign up.
    signup_code: SecretStr = SecretStr("")
    open_signup: bool = False

    session_idle_days: int = 7
    session_absolute_days: int = 30
    # A learner who came in with a code stays in on that phone. No browser keeps a cookie for longer than this.
    phone_session_days: int = 400
    # How many learners the owner may give codes to. Google's limited account for app makers ends at 50 phones.
    student_limit: int = 50
    # The seven subjects that came before those of the second term. Nobody is offered them unless this is on, and
    # who already has one keeps it.
    old_starters: bool = False
    argon2_memory_kib: int = 47_104
    argon2_time_cost: int = 2

    rate_limits: bool = True
    max_upload_mb: int = 60
    max_pages: int = 1_200
    # Heavy local work (OCR, embeddings) waits until this much memory is free.
    min_free_ram_gb: float = 1.5
    ocr_enabled: bool = True
    embeddings: Literal["off", "local"] = "off"
    # Off on a host that puts the API to sleep between requests. The work is then done in turns (core/jobs.py),
    # each shorter than a request may last there.
    run_worker: bool = True
    turn_seconds: float = 230.0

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
            if not self.signup_code.get_secret_value() and not self.open_signup:
                missing.append("signup_code (or open_signup=true)")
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
    def phone_cookie_name(self) -> str:
        return "__Host-ascend-phone" if self.cookie_secure else "ascend_phone"

    @property
    def origins(self) -> set[str]:
        return {self.public_url.rstrip("/"), *[o.rstrip("/") for o in self.trusted_origins]}


@lru_cache
def get_settings() -> Settings:
    return Settings()
