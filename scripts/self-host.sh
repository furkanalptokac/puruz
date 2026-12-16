#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
config=.env.production
action=${1:-up}
fail() { echo "Pürüz: $*" >&2; exit 1; }
runtime=${CONTAINER_ENGINE:-docker}
case "$runtime" in
  docker|podman) ;;
  *) fail "Use CONTAINER_ENGINE=docker or podman." ;;
esac

if [ ! -f "$config" ]; then
  case "$action" in init|up) ;; *) fail "Missing $config. Restore it before managing an existing installation." ;; esac
  umask 077
  db=$(openssl rand -hex 32)
  jwt=$(openssl rand -hex 48)
  (set -C; cat > "$config" <<EOF
CONTAINER_ENGINE=$runtime
PURUZ_URL=http://localhost:8090
PURUZ_HTTP_PORT=8090
PURUZ_DB_PASSWORD=$db
PURUZ_JWT_SECRET=$jwt
STORAGE_PROVIDER=local
EOF
  )
  echo "Created $config. Keep a private backup of this file."
fi

# Read only the engine. Compose parses the rest, including optional credentials.
saved=$(sed -n 's/^CONTAINER_ENGINE=//p' "$config")
case "$saved" in
  docker|podman) ;;
  *) fail "Check CONTAINER_ENGINE in $config." ;;
esac
[ "${CONTAINER_ENGINE:-$saved}" = "$saved" ] || fail "Engine differs from $config. Back up and restore before switching engines."
[ "$action" != init ] || exit 0

compose() {
  "$saved" compose --env-file "$config" -p puruz-prod -f docker-compose.prod.yml "$@"
}

case "$action" in
  up)
    compose up -d --build
    for attempt in $(seq 1 90); do
      if compose exec -T web wget -qO- http://127.0.0.1:8080/actuator/health 2>/dev/null | grep -q '"UP"'; then
        echo "Pürüz is ready. Open the PURUZ_URL configured in $config."
        exit 0
      fi
      sleep 2
    done
    fail "Startup timed out. Check ./scripts/self-host.sh logs."
    ;;
  down|ps|logs|stop|start|exec|run) compose "$@" ;;
  *) fail "Use init, up, down, ps, logs, stop, start, exec or run." ;;
esac
