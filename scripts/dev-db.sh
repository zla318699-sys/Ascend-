#!/bin/sh
# Starts the local PostgreSQL 17 cluster (Debian/Ubuntu) and creates roles and databases if missing.
set -eu
PORT="${PGPORT:-5433}"
pg_ctlcluster 17 main start 2>/dev/null || true
for db in ascend_dev ascend_test ascend_e2e; do
  sudo -u postgres psql -p "$PORT" -q -v owner_password="${ASCEND_OWNER_PASSWORD:-ascend_owner_dev}" \
    -v app_password="${ASCEND_APP_PASSWORD:-ascend_app_dev}" -v database="$db" -f "$(dirname "$0")/../infra/roles.sql"
done
echo "PostgreSQL 17 is ready on port $PORT"
