#!/usr/bin/env bash
# Starts the lab and waits until it answers. The two keys are signed here, with the lab's public secret.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
sign() { python3 - "$1" <<'PY'
import base64, hashlib, hmac, json, sys
secret = b"lab-only-secret-lab-only-secret-lab-only"
part = lambda value: base64.urlsafe_b64encode(value).rstrip(b"=")
head = part(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
body = part(json.dumps({"role": sys.argv[1], "iss": "supabase", "iat": 1700000000, "exp": 2000000000}).encode())
print((head + b"." + body + b"." + part(hmac.new(secret, head + b"." + body, hashlib.sha256).digest())).decode())
PY
}
LAB_ANON_KEY=$(sign anon); LAB_SERVICE_KEY=$(sign service_role)
export LAB_ANON_KEY LAB_SERVICE_KEY
[ "${1:-}" = key ] && { echo "$LAB_ANON_KEY"; exit 0; }
docker compose up -d --wait "$@"
