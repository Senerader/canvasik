#!/usr/bin/env bash
set -euo pipefail

APP_NAME="${APP_NAME:-canvasik}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

if [[ -f "${SCRIPT_DIR}/.env" ]]; then
	set -a
	# shellcheck source=/dev/null
	source "${SCRIPT_DIR}/.env"
	set +a
fi

DEPLOY_HOST="${DEPLOY_HOST:-}"
REMOTE_ROOT="${REMOTE_ROOT:-/srv/apps/${APP_NAME}}"
RELEASE_ID="${RELEASE_ID:-$(date -u +%Y%m%d%H%M%S)}"
REMOTE_RELEASE="${REMOTE_ROOT}/releases/${RELEASE_ID}"

if [[ -z "$DEPLOY_HOST" ]]; then
	echo "DEPLOY_HOST is required. Set it in deploy/.env or pass DEPLOY_HOST=user@host." >&2
	exit 1
fi

required_commands=(npm ssh rsync)
for command_name in "${required_commands[@]}"; do
	if ! command -v "$command_name" >/dev/null 2>&1; then
		echo "Missing required command: ${command_name}" >&2
		exit 1
	fi
done

echo "Building ${APP_NAME}..."
npm ci
npm run build

echo "Creating release directory ${REMOTE_RELEASE} on ${DEPLOY_HOST}..."
ssh "$DEPLOY_HOST" "mkdir -p $(printf '%q' "$REMOTE_RELEASE")"

echo "Uploading dist/ to ${REMOTE_RELEASE}..."
rsync -az --delete dist/ "${DEPLOY_HOST}:${REMOTE_RELEASE}/"

remote_env=$(printf 'REMOTE_ROOT=%q REMOTE_RELEASE=%q' "$REMOTE_ROOT" "$REMOTE_RELEASE")

echo "Activating release and reloading Caddy..."
ssh "$DEPLOY_HOST" "${remote_env} bash -s" <<'REMOTE_SCRIPT'
set -euo pipefail

if ! command -v caddy >/dev/null 2>&1; then
	echo "Caddy is not installed on the server." >&2
	exit 1
fi

ln -sfn "$REMOTE_RELEASE" "$REMOTE_ROOT/current"
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
REMOTE_SCRIPT

echo "Deployed ${APP_NAME} release ${RELEASE_ID}."
