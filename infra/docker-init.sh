#!/bin/sh
# Runs once, when the database volume is empty.
set -eu
psql -U "$POSTGRES_USER" -d postgres \
  -v owner_password="$ASCEND_OWNER_PASSWORD" -v app_password="$ASCEND_APP_PASSWORD" -v database=ascend \
  -f /infra/roles.sql
