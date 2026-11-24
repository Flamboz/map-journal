# Map Journal Backend

Fastify API for Map Journal: auth, events, attachments, sharing and geocoding. Data is stored in SQLite through `sql.js`.

## Run locally

```bash
pnpm install
cp .env.example .env   # then set AUTH_TOKEN_SECRET
pnpm dev               # http://localhost:4000
```

## Scripts

```bash
pnpm test        # route tests
pnpm build       # compile to dist/
pnpm start       # run dist/
```

Code layout, layering rules and every environment variable are described in [docs/backend.md](../docs/backend.md).
