#!/usr/bin/env bash
set -euo pipefail

APP_USER=nadiia
APP_DIR=/home/nadiia/map-journal
BUILD_DIR=/home/nadiia/map-journal-frontend-build
BACKEND_PM2=map-journal-backend
FRONTEND_PM2=map-journal-frontend
BACKEND_PORT=4000
FRONTEND_PORT=3000

# The deploy key logs in as root; pm2 and the checkout belong to $APP_USER.
if [ "$(id -u)" -eq 0 ]; then
  exec sudo -u "$APP_USER" -H bash -l "$0" "$@"
fi

# No terminal here: let pnpm replace node_modules without asking.
export CI=true

exec 9>/tmp/deploy-map-journal.lock
flock 9

cd "$APP_DIR"
git fetch -q origin master
git reset -q --hard origin/master
echo "Deploying $(git log --oneline -1)"

cd "$APP_DIR/backend"
pnpm install --frozen-lockfile
pnpm build
pm2 restart "$BACKEND_PM2" --update-env >/dev/null

# Build the frontend in a copy so the live site keeps serving the old .next
# until the new one is ready. The build only bakes in relative paths, so its
# .next can be moved into the live folder.
rsync -a --delete --exclude node_modules --exclude .next "$APP_DIR/frontend/" "$BUILD_DIR/"
cd "$BUILD_DIR"
pnpm install --frozen-lockfile
pnpm build

cd "$APP_DIR/frontend"
pnpm install --frozen-lockfile
rm -rf .next-old
if [ -d .next ]; then mv .next .next-old; fi
mv "$BUILD_DIR/.next" .next
pm2 restart "$FRONTEND_PM2" --update-env >/dev/null
rm -rf .next-old

for _ in $(seq 1 30); do
  if curl -fs "http://127.0.0.1:$BACKEND_PORT/events/labels" >/dev/null &&
    curl -fs "http://127.0.0.1:$FRONTEND_PORT/map-journal/auth/signin" | grep -q '<title>Map Journal</title>'; then
    echo "Deployed $(git rev-parse HEAD)"
    exit 0
  fi
  sleep 1
done

echo "The app did not come up on ports $BACKEND_PORT and $FRONTEND_PORT" >&2
pm2 logs "$BACKEND_PM2" --lines 30 --nostream >&2 || true
pm2 logs "$FRONTEND_PM2" --lines 30 --nostream >&2 || true
exit 1
