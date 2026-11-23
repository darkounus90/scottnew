#!/usr/bin/env bash
set -Eeuo pipefail

container="pedalazo-test-db-$$"
database="pedalazo_test_$(printf '%s' "$$" | sha256sum | cut -c1-16)"
cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run --rm --detach --name "$container" \
  -e POSTGRES_USER=test \
  -e POSTGRES_PASSWORD=test \
  -e POSTGRES_DB="$database" \
  -p 127.0.0.1::5432 \
  postgres:16-alpine >/dev/null

for attempt in $(seq 1 60); do
  port="$(docker port "$container" 5432/tcp | sed -E 's/.*:([0-9]+)$/\1/')"
  if [ -n "$port" ] && docker exec "$container" pg_isready -U test -d test >/dev/null 2>&1; then
    break
  fi
  if [ "$attempt" = 60 ]; then
    echo "Temporary PostgreSQL did not become ready." >&2
    exit 1
  fi
  sleep 1
done

DATABASE_URL="postgresql://test:test@127.0.0.1:${port}/${database}" \
TEST_DATABASE_URL="postgresql://test:test@127.0.0.1:${port}/${database}" \
npm run build

DATABASE_URL="postgresql://test:test@127.0.0.1:${port}/${database}" \
TEST_DATABASE_URL="postgresql://test:test@127.0.0.1:${port}/${database}" \
npm run test:integration