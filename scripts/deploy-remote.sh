#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
release=${1:?Release directory required}
commit=${2:?Commit required}
[[ "$commit" =~ ^[0-9a-f]{40}$ ]] || exit 1
[[ "$release" == /opt/scottnew/releases/commit-"$commit"-* ]] || exit 1
cd "$release"
exec 9>/opt/scottnew/deploy.lock
flock -n 9 || { echo 'Another deployment is running.' >&2; exit 1; }
project=$(docker inspect pedalazo-web --format '{{index .Config.Labels "com.docker.compose.project"}}')
config=$(docker inspect pedalazo-web --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}')
old=$(docker inspect pedalazo-web --format '{{.Image}}')
image="pedalazo-web:$commit"
test_id="pedalazo-check-${commit:0:12}-$$"
switched=false
cleanup() {
  result=$?
  trap - EXIT
  docker rm -f "$test_id" >/dev/null 2>&1 || true
  docker network rm "$test_id" >/dev/null 2>&1 || true
  if [ "$result" -ne 0 ] && [ "$switched" = true ]; then
    echo 'Deployment failed; restoring previous application image.' >&2
    docker tag "$old" pedalazo-web:latest
    docker compose -p "$project" -f "$config" up -d --no-deps web
    restored=false
    for attempt in $(seq 1 30); do
      if curl -fsS -o /dev/null http://127.0.0.1:3100/checkout; then restored=true; break; fi
      sleep 1
    done
    [ "$restored" = true ] || echo 'ERROR: previous application did not become ready.' >&2
    echo 'Database migrations are additive and are not reverted automatically.' >&2
  fi
  exit "$result"
}
trap cleanup EXIT
printf '%s\n' "$commit" > public/release.txt
docker build -t "$image" .
docker run --rm --entrypoint sh "$image" -c 'test ! -e /app/.env && test ! -e /app/.env.local && test -f /app/.next/server/app/checkout/page.js'
# The candidate runs against a disposable database, with no production secrets or mounts.
docker network create "$test_id" >/dev/null
docker run -d --name "$test_id" --network "$test_id" \
  -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_USER=test \
  -e POSTGRES_DB=pedalazo_test_0123456789abcdef postgres:17-alpine >/dev/null
for attempt in $(seq 1 30); do
  if docker exec "$test_id" pg_isready -U test -d pedalazo_test_0123456789abcdef >/dev/null 2>&1; then break; fi
  [ "$attempt" -lt 30 ] || exit 1
  sleep 1
done
docker run --rm --network "$test_id" \
  -e DATABASE_URL="postgresql://test@$test_id:5432/pedalazo_test_0123456789abcdef" \
  -e TEST_DATABASE_URL="postgresql://test@$test_id:5432/pedalazo_test_0123456789abcdef" \
  -e TMPDIR=/tmp "$image" npm run test:integration
/opt/scottnew/backup.sh
# Abort if another operator replaced the live image during candidate validation.
[ "$(docker inspect pedalazo-web --format '{{.Image}}')" = "$old" ] || { echo 'Live image changed; aborting.' >&2; exit 1; }
docker run --rm --network scottnew_default --env-file /opt/scottnew/web.env "$image" npm run db:migrate
docker tag "$old" "pedalazo-web:rollback-${commit:0:12}"
docker tag "$image" pedalazo-web:latest
switched=true
docker compose -p "$project" -f "$config" up -d --no-deps web
ready=false
for attempt in $(seq 1 30); do
  if [ "$(curl -fsS http://127.0.0.1:3100/release.txt 2>/dev/null || true)" = "$commit" ]; then ready=true; break; fi
  sleep 1
done
[ "$ready" = true ]
for path in / /productos /carrito /checkout /login /api/catalog/products; do
  curl -fsS -o /dev/null "http://127.0.0.1:3100$path"
done
[ "$(curl -fsS https://www.bikeclubpedalazo.online/release.txt)" = "$commit" ]
for path in / /productos /carrito /checkout /login /api/catalog/products; do
  curl -fsS -o /dev/null "https://www.bikeclubpedalazo.online$path"
done
docker inspect pedalazo-web --format 'LIVE_IMAGE={{.Image}} STATUS={{.State.Status}}'
printf 'DEPLOYED_COMMIT=%s\n' "$commit"
