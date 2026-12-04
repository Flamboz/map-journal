# Deployment

The app runs on a Hetzner server at https://178.105.186.57.sslip.io/map-journal.
pm2 (as `nadiia`) runs `map-journal-backend` on `127.0.0.1:4000` and
`map-journal-frontend` on `127.0.0.1:3000` from `/home/nadiia/map-journal`.
nginx proxies `/map-journal` to the frontend and `/map-journal-api/` to the backend.
The server's `backend/.env` and `frontend/.env*` are not in git; a deploy keeps them.

Every push to `master` runs `.github/workflows/deploy.yml`: backend build and
tests, frontend lint, tests and build, then SSH to the server with the
`DEPLOY_SSH_KEY` secret. That key may only run `/usr/local/bin/deploy-map-journal`,
a copy of `scripts/deploy.sh`, which resets the checkout to `origin/master`,
builds both apps, restarts both pm2 processes and waits for them to answer.
The frontend is built in `/home/nadiia/map-journal-frontend-build` and its
`.next` moved into place just before the restart, so the site stays up during
the build.
Re-run a deploy from the Actions tab (Run workflow).

After changing `scripts/deploy.sh`, copy it to the server:

```bash
scp scripts/deploy.sh root@178.105.186.57:/usr/local/bin/deploy-map-journal
```
