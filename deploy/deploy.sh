#!/usr/bin/env bash
# Zero-downtime deploy of origin/main using release folders:
#
#   /var/www/techno27/repo/                     git clone, only used to fetch
#   /var/www/techno27/shared/.env.production.local   secrets (chmod 600)
#   /var/www/techno27/releases/<time>-<sha>/    one folder per deploy, built in isolation
#   /var/www/techno27/current -> releases/...   what PM2 runs
#   /var/www/techno27-uploads/                  user uploads, shared by every release
#
# The live site keeps running from `current` while the new release builds. Only a successful build
# moves the link and reloads PM2 (one process at a time). A failed build changes nothing and its folder
# is deleted. If the new release fails the health check, the previous one is put back automatically.
# Releases older than 2 days are deleted, except the live one and the one before it (the rollback target).
#
# Usage:   bash /var/www/techno27/repo/deploy/deploy.sh            deploy latest main
#          bash /var/www/techno27/repo/deploy/deploy.sh rollback   switch back to the previous release
set -euo pipefail

BASE=/var/www/techno27
UPLOADS=/var/www/techno27-uploads
MAX_AGE_MIN=2880   # delete releases older than 2 days

reload() {
  ln -sfn "$1" "$BASE/current"
  pm2 startOrReload "$BASE/current/deploy/ecosystem.config.cjs" --update-env
  pm2 save
  sleep 4
  curl -fsS -o /dev/null -w "Health check: HTTP %{http_code}\n" http://127.0.0.1:3000/ \
    || { echo "App did not respond on :3000 — check: pm2 logs techno27"; return 1; }
}

if [[ "${1:-}" == "rollback" ]]; then
  now="$(readlink -f "$BASE/current")"
  prev="$(ls -1dt "$BASE"/releases/*/ | sed 's:/$::' | grep -vx "$now" | head -1)"
  [[ -n "$prev" ]] || { echo "No previous release to roll back to"; exit 1; }
  echo "==> Rolling back to $(basename "$prev")"
  reload "$prev" || exit 1
  exit 0
fi

echo "==> Fetching main"
git -C "$BASE/repo" fetch --prune origin
# Keep repo/ (and so this script) current for the next run; git replaces files rather than editing in place,
# so the copy of this script already running is unaffected.
git -C "$BASE/repo" checkout -q main && git -C "$BASE/repo" reset -q --hard origin/main
SHA="$(git -C "$BASE/repo" rev-parse --short origin/main)"
REL="$BASE/releases/$(date +%Y%m%d-%H%M%S)-$SHA"
PREV="$(readlink -f "$BASE/current" || true)"
mkdir -p "$REL"
trap 'echo "==> Failed; live site unchanged. Removing $(basename "$REL")"; rm -rf "$REL"' ERR
git -C "$BASE/repo" archive origin/main | tar -x -C "$REL"

# Shared secrets and uploads are links, so every release sees the same ones.
ln -s "$BASE/shared/.env.production.local" "$REL/.env.production.local"
rm -rf "$REL/public/uploads"
ln -s "$UPLOADS" "$REL/public/uploads"

echo "==> Installing dependencies in $(basename "$REL")"
cd "$REL"
npm ci --include=dev --no-audit --no-fund   # dev deps (TypeScript) are needed for the build

echo "==> Building"
# t3.large (8 GB): leaves room for the live app while the new build compiles.
# The server has no IPv6 route; Google Fonts (fetched by next/font during the build) resolve to IPv6 first, and Node's
# parallel IPv6/IPv4 attempt (250ms each) times out under build load. Connect over IPv4 only.
NODE_OPTIONS="--max-old-space-size=4096 --dns-result-order=ipv4first --no-network-family-autoselection" npm run build

echo "==> Switching to $SHA"
trap - ERR
if ! reload "$REL"; then
  echo "==> New release unhealthy, rolling back to $(basename "$PREV")"
  reload "$PREV" || true
  rm -rf "$REL"
  exit 1
fi

echo "==> Pruning releases older than 2 days"
prev="$(ls -1dt "$BASE"/releases/*/ | sed 's:/$::' | grep -vx "$REL" | head -1 || true)"
find "$BASE/releases" -mindepth 1 -maxdepth 1 -type d -mmin +$MAX_AGE_MIN | grep -vxF -e "$REL" -e "${prev:-$REL}" | xargs -r rm -rf || true
echo "Deployed $SHA"
