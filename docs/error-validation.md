# Error Handling & Validation

## Backend

- Request bodies are shape-checked by Fastify JSON schemas (`src/routes/schemas/`).
- Value rules (lengths, dates, ratings, allowed labels, share recipients) live in the services, so create and update apply the same rules.
- Every error response has the body `{ error, message }`: `error` is a stable code clients can branch on, `message` is safe to show to users. Errors Fastify raises itself use the same body; a schema mismatch is `400 INVALID_REQUEST`.
- Unexpected errors are logged and returned as `500 SERVER_ERROR`.

## Frontend

- Forms validate with Zod (`lib/eventForm.ts`) before sending. The backend stays the authority; the form mirrors its limits so users get feedback early.
- Every API response is parsed with a Zod schema in `lib/api/schemas.ts`; a response of the wrong shape fails in the API layer.
- API failures throw `ApiClientError` with a caller-facing `code`. Use `getApiErrorMessage(error, fallback)` to show the backend's message for a rejected request (4xx) and a generic fallback otherwise.
- `app/error.tsx` catches errors a page throws and offers "Try again" and "Back to map". There is no external error logging yet.
