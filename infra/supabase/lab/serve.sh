#!/usr/bin/env bash
# All of it on this computer: two containers as on Vercel, behind front.mjs, with the lab's database, pooler and files.
#   infra/supabase/lab/serve.sh        then open https://localhost:8443 (it signs its own certificate)
#   infra/supabase/lab/serve.sh stop   ends the containers and the front, and leaves the lab
# The browser tests against it:
#   eval "$(infra/supabase/lab/serve.sh env)" && cd apps/web && npx playwright test --project=phone
set -euo pipefail
LAB=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd "$LAB/../../.."
KEPT=.data/lab
value() { sed -n "s/^$1=//p" "$KEPT/vercel.env"; }
stop() {
  if [ -f "$KEPT/front.pid" ]; then kill "$(cat "$KEPT/front.pid")" 2>/dev/null || true; rm "$KEPT/front.pid"; sleep 0.5; fi
  for n in 1 2; do docker unpause "ascend-app-$n" >/dev/null 2>&1 || true; docker rm -f "ascend-app-$n" >/dev/null 2>&1 || true; done
}
case "${1:-}" in
  stop) stop; exit ;;
  env)
    echo "export ASCEND_E2E_URL=https://localhost:8443 ASCEND_E2E_CODE=$(value ASCEND_SIGNUP_CODE) ASCEND_E2E_OWNER_URL=postgresql+psycopg://postgres:lab@localhost:55432/postgres"
    exit ;;
esac
stop
"$LAB/up.sh" >/dev/null 2>&1
(cd apps/api && uv run python -m ascend.ops.cloud prepare --supabase https://labslabslabslabslabs.supabase.co --pooler localhost \
  --public-key "$("$LAB/up.sh" key)" --app https://nobody.invalid --to "../../$KEPT" >/dev/null)
gateway=$(docker network inspect ascend-lab_default --format '{{(index .IPAM.Config 0).Gateway}}')
sed "s#https://nobody.invalid#http://$gateway:8444#g" "$KEPT/setup.sql" |
  PGPASSWORD=lab psql "host=localhost port=55432 user=postgres dbname=postgres" -v ON_ERROR_STOP=1 -qAt >/dev/null 2>&1
# LAB_BUILD: more options for docker build, for a network that needs them.
# shellcheck disable=SC2086
docker build -q -f Dockerfile.vercel -t ascend:lab ${LAB_BUILD:-} . >/dev/null

# What the cloud's settings say, with the lab's addresses, and without limits per visitor: every test comes from one.
# The browser's tests study the older subjects as well, so these are offered here (as in apps/web/playwright.config.ts).
password=$(value ASCEND_DATABASE_URL | sed -E 's#^[^:]+://[^:]+:([^@]*)@.*#\1#')
(umask 077; grep -vE '^ASCEND_(DATABASE_URL|PUBLIC_URL|BUCKET_URL)=' "$KEPT/vercel.env" > "$KEPT/container.env")
cat >> "$KEPT/container.env" <<ENV
ASCEND_DATABASE_URL=postgresql+psycopg://ascend_app.lab:$password@pooler:6543/postgres
ASCEND_PUBLIC_URL=https://localhost:8443
ASCEND_BUCKET_URL=http://storage:5000
ASCEND_RATE_LIMITS=false
ASCEND_OLD_STARTERS=true
ENV
for n in 1 2; do
  docker run -d --name "ascend-app-$n" --network ascend-lab_default --memory 2g --memory-swap 2g --cpus 1 \
    --read-only --tmpfs /tmp:size=500m,mode=1777 -p "127.0.0.1:830$n:8000" --env-file "$KEPT/container.env" ascend:lab >/dev/null
done
for n in 1 2; do
  for _ in $(seq 100); do curl -fs -m 1 "http://localhost:830$n/api/v1/health" >/dev/null && continue 2; sleep 0.2; done
  echo "ascend-app-$n does not answer:" >&2; docker logs "ascend-app-$n" 2>&1 | tail -20 >&2; exit 1
done
nohup node "$LAB/front.mjs" ascend-app-1=http://localhost:8301 ascend-app-2=http://localhost:8302 > "$KEPT/front.log" 2>&1 &
echo $! > "$KEPT/front.pid"
for _ in $(seq 40); do curl -fks -m 2 https://localhost:8443/api/v1/health >/dev/null && break; sleep 0.25; done
echo "https://localhost:8443, sign-up code $(value ASCEND_SIGNUP_CODE)"
