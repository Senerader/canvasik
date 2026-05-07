#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
	echo "Usage: $0 /path/to/cloudflare-origin-certificate.pem" >&2
	exit 1
fi

CERT_FILE="$1"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

if [[ -f "${SCRIPT_DIR}/.env" ]]; then
	set -a
	# shellcheck source=/dev/null
	source "${SCRIPT_DIR}/.env"
	set +a
fi

APP_DOMAIN="${APP_DOMAIN:-canvasik.puzoapps.com}"
DEPLOY_HOST="${DEPLOY_HOST:-}"
REMOTE_CERT_DIR="${REMOTE_CERT_DIR:-/etc/ssl/canvasik}"
REMOTE_CERT_FILE="${REMOTE_CERT_DIR}/${APP_DOMAIN}.pem"
REMOTE_KEY_FILE="${REMOTE_CERT_DIR}/${APP_DOMAIN}.key"

if [[ -z "$DEPLOY_HOST" ]]; then
	echo "DEPLOY_HOST is required. Set it in deploy/.env or pass DEPLOY_HOST=root@host." >&2
	exit 1
fi

if [[ ! -f "$CERT_FILE" ]]; then
	echo "Certificate file does not exist: ${CERT_FILE}" >&2
	exit 1
fi

scp "$CERT_FILE" "${DEPLOY_HOST}:/tmp/${APP_DOMAIN}.pem"

ssh "$DEPLOY_HOST" "APP_DOMAIN=$(printf '%q' "$APP_DOMAIN") REMOTE_CERT_DIR=$(printf '%q' "$REMOTE_CERT_DIR") REMOTE_CERT_FILE=$(printf '%q' "$REMOTE_CERT_FILE") REMOTE_KEY_FILE=$(printf '%q' "$REMOTE_KEY_FILE") bash -s" <<'REMOTE_SCRIPT'
set -euo pipefail

install -d -m 750 -o root -g caddy "$REMOTE_CERT_DIR"
install -m 640 -o root -g caddy "/tmp/${APP_DOMAIN}.pem" "$REMOTE_CERT_FILE"

if [[ ! -f "$REMOTE_KEY_FILE" ]]; then
	echo "Missing private key on server: ${REMOTE_KEY_FILE}" >&2
	exit 1
fi
chown root:caddy "$REMOTE_KEY_FILE"
chmod 640 "$REMOTE_KEY_FILE"

openssl x509 -in "$REMOTE_CERT_FILE" -noout -subject -issuer -dates

cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.backup.$(date -u +%Y%m%d%H%M%S)"
python3 - "$REMOTE_CERT_FILE" "$REMOTE_KEY_FILE" <<'PY'
from pathlib import Path
import sys

cert, key = sys.argv[1], sys.argv[2]
path = Path("/etc/caddy/Caddyfile")
text = path.read_text()
if "tls internal" not in text:
    raise SystemExit("Expected tls internal in /etc/caddy/Caddyfile")
path.write_text(text.replace("tls internal", f"tls {cert} {key}", 1))
PY

caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
REMOTE_SCRIPT

echo "Installed Origin Certificate for ${APP_DOMAIN}."
