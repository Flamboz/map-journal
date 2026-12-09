# Backend

- Fastify API in `backend/`, SQLite through `sql.js`.
- Layers, each calling only the one below:
  - `src/routes/`: HTTP concerns only. Parse params, require auth, call a service, send the reply.
  - `src/services/`: business rules. Services return a `ServiceResult` (`success` / `failure`) instead of throwing for expected errors.
  - `src/db/queries/`: every SQL statement. Services never write SQL.
  - `src/db/sqlite.ts`: connection, table creation and migrations for older database files.
- `src/services/eventModel.ts` is the single source for the event domain: allowed labels and visit companies, length limits, upload limits, row types and the response types (`EventDto`, `EventPhotoDto`).
- Validate inputs server-side; see [error-validation.md](error-validation.md).
- The database lives in the server's memory and is written back to `SQLITE_PATH` on every change, so nothing else may write that file while the server runs: a second process's writes would be overwritten. Work over existing rows runs inside the server instead.

## Places

- Events store `city` and `place` (street and building number, e.g. "Olenivska Street, 9"; the area when there is no street) from reverse geocoding at create and move (`src/utils/geocode.ts`). `place` is NULL until looked up; the server looks those up in the background on startup (`src/services/eventPlaceBackfill.ts`), about one per second.
- One-off data changes go in `migrateData()` in `src/db/sqlite.ts`, numbered with SQLite's `user_version`.

## Photos

- Each uploaded photo is stored as sent, plus two resized WebP copies beside it (`src/services/photoVariants.ts`): a display copy (2048px longest side) for carousels and viewers, and a thumbnail (720px) for lists. The copies are turned upright and carry no metadata, so a phone's GPS position stays in the original only.
- `EventPhotoDto` has `url` (the original), `displayUrl` and `thumbUrl`. A photo without copies (videos, GIFs, files sharp cannot decode such as iPhone HEIC) gets the original in all three.
- On startup the server makes copies for photos uploaded before copies existed (`src/services/photoVariantBackfill.ts`), in the background; until then the original is served. Photos it cannot resize are tried again on the next start.
- `sharp` installs from prebuilt binaries, so its install script stays switched off in `pnpm-workspace.yaml`.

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
