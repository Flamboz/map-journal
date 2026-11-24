# Project Structure

```
project-root/
├── backend/                      # Fastify API (see docs/backend.md)
│   ├── .env.example              # Backend environment variables
│   ├── src/
│   │   ├── routes/               # HTTP only: parse params, check auth, call a service, send the reply
│   │   │   ├── events/           # One register*Route.ts file per endpoint
│   │   │   └── schemas/          # Fastify JSON schemas for request bodies
│   │   ├── services/             # Business rules; eventModel.ts holds the event types and allowed values
│   │   ├── db/
│   │   │   ├── sqlite.ts         # Connection, schema creation and migrations
│   │   │   └── queries/          # Every SQL statement lives here
│   │   ├── auth/                 # Token signing and the request auth guard
│   │   └── utils/                # Validators, geocoding, file cleanup, upload URL signing
│   └── tests/                    # Route-level tests against a temporary database
├── frontend/                     # Next.js app (see docs/frontend-guidelines.md)
│   ├── app/                      # App Router routes: map (home), events/[eventId], timeline, auth
│   │   └── components/           # UI and hooks shared by more than one route
│   ├── components/               # App shell: header, providers, session guard
│   ├── lib/
│   │   ├── api/                  # Backend client: requests, response schemas, errors
│   │   ├── eventForm.ts          # Event form schema and state, shared by create and edit
│   │   └── useAuthSession.ts     # How client components read the signed-in user
│   ├── public/                   # Static assets
│   └── test/                     # Test setup and fixtures
├── docs/                         # Agent and contributor docs (this folder)
└── AGENTS.md                     # Root agent landing
```

- Start in `frontend/` for UI work and `backend/` for API work.
- Build, test and lint scripts are in each package's `package.json`.
