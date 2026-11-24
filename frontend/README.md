# Map Journal Frontend

Next.js App Router frontend for creating, browsing, and filtering map-based events with photos and authentication.

## Requirements

- Node.js 20+
- pnpm

## Run Locally

Install dependencies:

```bash
pnpm install
```

Start development server:

```bash
pnpm dev
```

Run tests:

```bash
pnpm test
```

Watch tests:

```bash
pnpm test:watch
```

Lint:

```bash
pnpm lint
```

Build and run production:

```bash
pnpm build
pnpm start
```

## Backend Dependency

This frontend expects the Fastify backend in `../backend` to be running for API-backed map and auth flows.

## Project Notes

- Main app routes are under `app/`: the map (home page), `events/[eventId]`, `timeline` and `auth`.
- UI and hooks shared between routes are in `app/components/`; the app shell is in `components/`.
- The backend API client is in `lib/api/`; the event form schema is in `lib/eventForm.ts`.
- Test setup is in `test/setup.ts` and shared fixtures in `test/fixtures.ts`.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Backend URL used by the browser |
| `BACKEND_URL` | | Backend URL used by server rendering, when it differs from the public one |
| `NEXT_PUBLIC_BASE_PATH` | `/map-journal` | Path the app is served under |
