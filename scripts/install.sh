#!/usr/bin/env bash
# Installs ASCEND on Ubuntu 22.04 or 24.04, including Ubuntu inside Windows (WSL2).
# Safe to run again: it creates only what is missing and never touches an existing .env or database.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
ROOT=$PWD
DB_NAME=${ASCEND_DB_NAME:-ascend}
PORT=${ASCEND_PORT:-8000}
# A computer with several PostgreSQL clusters can name another one.
CLUSTER=${ASCEND_PG_CLUSTER:-main}

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
fail() { printf '\n\033[31m%s\033[0m\n' "$*" >&2; exit 1; }
root() { if [ "$(id -u)" = 0 ]; then "$@"; else sudo "$@"; fi; }
as_postgres() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else sudo -u postgres "$@"; fi; }

command -v apt-get >/dev/null || fail "This script needs Ubuntu or Debian. On Windows, install WSL first: docs/guides/install-windows.ar.md"
free_mb=$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo)
disk_mb=$(df -Pm "$ROOT" | awk 'NR==2 {print $4}')
[ "$free_mb" -ge 900 ] || fail "Only ${free_mb} MB of memory is free. Close something and run this again; 900 MB is enough."
[ "$disk_mb" -ge 3000 ] || fail "Only ${disk_mb} MB of disk is free. The installation needs about 3 GB."

say "1/6 System packages"
missing=()
for package in curl ca-certificates gnupg lsb-release tesseract-ocr tesseract-ocr-ara tesseract-ocr-eng; do
  dpkg -s "$package" >/dev/null 2>&1 || missing+=("$package")
done
if [ ${#missing[@]} -gt 0 ]; then root apt-get update -qq; root apt-get install -y -qq "${missing[@]}"; fi
if ! dpkg -s postgresql-17 postgresql-17-pgvector >/dev/null 2>&1; then
  # PostgreSQL's own repository, because Ubuntu ships an older version.
  key=/usr/share/keyrings/postgresql.asc
  curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc | root tee "$key" >/dev/null
  echo "deb [signed-by=$key] https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" | root tee /etc/apt/sources.list.d/pgdg.list >/dev/null
  root apt-get update -qq
  root apt-get install -y -qq postgresql-17 postgresql-17-pgvector
fi
if ! command -v uv >/dev/null; then curl -fsSL https://astral.sh/uv/install.sh | sh; export PATH="$HOME/.local/bin:$PATH"; fi
# apps/web/package.json names the oldest Node that will do. The whole number counts: 22.4 is not 22.22.
node_min=$(sed -n 's/.*"node": ">=\([0-9.]*\)".*/\1/p' apps/web/package.json)
node_ok() {
  local have
  have=$(node -p process.versions.node 2>/dev/null) || return 1
  [ "$(printf '%s\n' "$node_min" "$have" | sort -V | head -1)" = "$node_min" ]
}
if ! node_ok; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | root bash - >/dev/null
  root apt-get install -y -qq nodejs
  hash -r
  node_ok || fail "ASCEND needs Node ${node_min} or newer, and this computer still answers with $(node -v 2>/dev/null || echo none). Another Node may stand first in PATH ($(command -v node || echo none)): update or remove it, and run this again."
fi

say "2/6 PostgreSQL 17"
root pg_ctlcluster 17 "$CLUSTER" start 2>/dev/null || true
PG_PORT=$(pg_lsclusters -h | awk -v c="$CLUSTER" '$1 == 17 && $2 == c {print $3}')
for _ in $(seq 20); do as_postgres pg_isready -q -p "$PG_PORT" && break; sleep 0.5; done
as_postgres pg_isready -q -p "$PG_PORT" || fail "PostgreSQL 17 did not start. Look at /var/log/postgresql/"

say "3/6 Settings"
secret() { head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 40; }
if [ ! -f .env ]; then
  owner=$(secret); app=$(secret)
  umask 077
  cat > .env <<ENV
# Written by scripts/install.sh. Secrets: keep this file on this computer and out of Git.
ASCEND_ENV=dev
ASCEND_DATABASE_URL=postgresql+psycopg://ascend_app:${app}@localhost:${PG_PORT}/${DB_NAME}
ASCEND_OWNER_DATABASE_URL=postgresql+psycopg://ascend_owner:${owner}@localhost:${PG_PORT}/${DB_NAME}
ASCEND_SECRET_KEY=$(secret)$(secret)
ASCEND_PUBLIC_URL=http://localhost:${PORT}
ASCEND_MIN_FREE_RAM_GB=1.0
ASCEND_EMBEDDINGS=off
ASCEND_PG_CLUSTER=${CLUSTER}
ENV
  umask 022
  fresh=1
else
  echo ".env is already here. Nothing in it was changed."
  fresh=0
fi
value() { sed -n "s/^$1=//p" .env | head -1; }
password() { value "$1" | sed -E 's#^[^:]+://[^:]+:([^@]*)@.*#\1#'; }

say "4/6 Database"
as_postgres psql -q -p "$PG_PORT" -v owner_password="$(password ASCEND_OWNER_DATABASE_URL)" -v app_password="$(password ASCEND_DATABASE_URL)" -v database="$DB_NAME" -f - < infra/roles.sql
if [ "$fresh" = 1 ]; then
  # The roles may be left from an earlier installation whose .env is gone: give them the new passwords.
  as_postgres psql -q -p "$PG_PORT" -v o="$(password ASCEND_OWNER_DATABASE_URL)" -v a="$(password ASCEND_DATABASE_URL)" <<'SQL'
alter role ascend_owner password :'o';
alter role ascend_app password :'a';
SQL
fi
extra=(); [ "$(value ASCEND_EMBEDDINGS)" = local ] && extra=(--extra semantic)
(cd apps/api && uv sync --frozen --no-dev "${extra[@]}" -q && uv run --no-dev alembic upgrade head)

say "5/6 Interface"
(cd apps/web && npm ci --no-audit --no-fund --loglevel=error && npm run build --silent -- --logLevel warn)

say "6/6 Check"
chmod +x scripts/ascend
scripts/ascend doctor
printf '\nReady. Start it with:\n  scripts/ascend start\n'
