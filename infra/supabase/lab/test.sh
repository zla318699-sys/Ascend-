#!/usr/bin/env bash
# The server's tests as ASCEND would run on Vercel: its restricted role through Supabase's pooler in transaction mode,
# and every file in Supabase's own file store. The set-up is the generated one, run twice.
#   infra/supabase/lab/test.sh [pytest arguments]
set -euo pipefail
LAB=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd "$LAB/../../../apps/api"
KEPT=../../.data/lab
"$LAB/up.sh" >/dev/null 2>&1
uv run python -m ascend.ops.cloud prepare --supabase https://labslabslabslabslabs.supabase.co --pooler localhost \
  --public-key "$("$LAB/up.sh" key)" --app https://nobody.invalid --to "$KEPT" >/dev/null
value() { sed -n "s/^$1=//p" "$KEPT/vercel.env"; }
password=$(value ASCEND_DATABASE_URL | sed -E 's#^[^:]+://[^:]+:([^@]*)@.*#\1#')
export PGPASSWORD=lab
owner() { local database=$1; shift; psql "host=localhost port=55432 user=postgres dbname=$database" -v ON_ERROR_STOP=1 -qAt "$@"; }
for _ in 1 2; do owner postgres -f "$KEPT/setup.sql" >/dev/null 2>&1; done
# An update as the owner does it, with nothing but the tables: from those of the version that is published to the newest.
newest=$(uv run alembic heads 2>/dev/null | cut -d' ' -f1); before=0004 # The tables of 0.3.1. Change it when another version is published.
uv run alembic downgrade "$newest:$before" --sql 2>/dev/null | owner postgres >/dev/null
uv run python -m ascend.ops.cloud update --to "$KEPT" >/dev/null
for _ in 1 2; do owner postgres -f "$KEPT/update.sql" >/dev/null 2>&1; done
reached=$(owner postgres -c 'select version_num from alembic_version')
echo "updated from $before to $reached"; [ "$reached" = "$newest" ]
export ASCEND_TEST_LAB_URL=postgresql+psycopg://postgres:lab@localhost:55432/postgres
export ASCEND_TEST_BUCKET_URL=http://localhost:55000 ASCEND_TEST_BUCKET_PUBLIC_KEY ASCEND_TEST_BUCKET_KEY
ASCEND_TEST_BUCKET_PUBLIC_KEY=$(value ASCEND_BUCKET_PUBLIC_KEY); ASCEND_TEST_BUCKET_KEY=$(value ASCEND_BUCKET_KEY)

part() {
  local database=$1; shift
  owner postgres -c "select 'create database $database' where not exists (select from pg_database where datname = '$database')" | owner postgres
  owner "$database" >/dev/null 2>&1 -c 'create schema if not exists extensions' -c 'create extension if not exists vector with schema extensions' \
    -c 'create extension if not exists pg_trgm with schema extensions' -c 'create extension if not exists citext with schema extensions' \
    -c 'grant usage on schema extensions to ascend_app'
  ASCEND_TEST_DATABASE_URL=postgresql+psycopg://ascend_app.lab:$password@localhost:6543/$database \
  ASCEND_TEST_OWNER_DATABASE_URL=postgresql+psycopg://postgres:lab@localhost:55432/$database \
    uv run pytest -p no:cacheprovider "$@"
}
if [ $# -gt 0 ]; then part lab_1 "$@"; exit; fi
# Three databases, so that the parts do not wait for each other.
parts=("" "" ""); i=0
for file in $(ls -S tests/api/test_*.py); do parts[i % 3]+=" $file"; i=$((i + 1)); done
running=()
for i in 0 1 2; do part "lab_$((i + 1))" ${parts[i]} & running+=($!); done
failed=0; for one in "${running[@]}"; do wait "$one" || failed=1; done
exit $failed
