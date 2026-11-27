#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")/.."
if [ -n "$(git status --porcelain)" ]; then
  echo 'Commit or stash changes before deploying.' >&2
  exit 1
fi
npm run lint
npm test
commit=$(git rev-parse HEAD)
remote=${DEPLOY_HOST:-root@213.199.35.24}
identity=${DEPLOY_IDENTITY:-$HOME/.ssh/hermes_vps_ed25519}
release="/opt/scottnew/releases/commit-${commit}-$(date -u +%Y%m%dT%H%M%SZ)"
ssh_args=(-o BatchMode=yes -o ConnectTimeout=10 -i "$identity")
ssh "${ssh_args[@]}" "$remote" "mkdir -p '$release'"
git archive "$commit" | ssh "${ssh_args[@]}" "$remote" "tar -xf - -C '$release'"
ssh "${ssh_args[@]}" "$remote" "bash '$release/scripts/deploy-remote.sh' '$release' '$commit'"
python3 - "$commit" <<'PY'
import sys, urllib.request
expected = sys.argv[1]
base = 'https://www.bikeclubpedalazo.online'
with urllib.request.urlopen(base + '/release.txt', timeout=30) as response:
    assert response.read().decode().strip() == expected, 'Public release mismatch'
for path in ['/', '/productos', '/carrito', '/checkout', '/login', '/api/catalog/products']:
    with urllib.request.urlopen(base + path, timeout=30) as response:
        assert response.status == 200
        print(f'PUBLIC {path}: {response.status}')
print('Public commit verified:', expected)
PY
