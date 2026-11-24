# Backend

- Fastify API in `backend/`, SQLite through `sql.js`.
- Layers, each calling only the one below:
  - `src/routes/`: HTTP concerns only. Parse params, require auth, call a service, send the reply.
  - `src/services/`: business rules. Services return a `ServiceResult` (`success` / `failure`) instead of throwing for expected errors.
  - `src/db/queries/`: every SQL statement. Services never write SQL.
  - `src/db/sqlite.ts`: connection, table creation and migrations for older database files.
- `src/services/eventModel.ts` is the single source for the event domain: allowed labels and visit companies, length limits, upload limits, row types and the response types (`EventDto`, `EventPhotoDto`).
- Validate inputs server-side; see [error-validation.md](error-validation.md).

## Environment

Copy `backend/.env.example` to `backend/.env`.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `AUTH_TOKEN_SECRET` | yes | | Signs auth tokens and upload URLs |
| `PORT` | no | `4000` | Port to listen on (binds to 127.0.0.1) |
| `SQLITE_PATH` | no | `./data.sqlite` | Database file |
| `UPLOADS_DIR` | no | `./uploads` | Where attachments are stored |
| `AUTH_TOKEN_TTL_SECONDS` | no | 30 days | Auth token lifetime |
| `GEOCODER_PROVIDER` | no | `nominatim` | `nominatim` or `locationiq` (reverse geocoding only) |
| `GEOCODER_KEY` | for LocationIQ | | LocationIQ API key |
| `GEOCODER_USER_AGENT` | no | `MapJournal/1.0` | Sent with every geocoder request; Nominatim requires one |
| `GEOCODER_REFERER` | no | | Optional `Referer` header for geocoder requests |
| `GEOCODER_TIMEOUT_MS` | no | `5000` | Per-request geocoder timeout |

Geocoder requests are queued at most one per 1.1 s to respect Nominatim's usage policy.
