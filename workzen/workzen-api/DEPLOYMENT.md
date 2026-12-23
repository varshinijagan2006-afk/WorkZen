# Render deployment

Create a Render Web Service from this repository and set its **Root Directory** to `workzen/workzen-api`. Select the Docker runtime and use the included `Dockerfile`. The image serves Laravel from `public/` through Apache and listens on Render's `PORT` (defaulting to `10000` for local container use). Set the Render health check path to `/api/health`.

Configure these values in the Render service's environment settings:

- `APP_KEY`: a newly generated Laravel application key; keep it in Render, not in the repository.
- `APP_URL`: the public URL of this API service.
- `FRONTEND_URL`: the deployed frontend's origin, including its scheme and hostname, for CORS.
- `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`: credentials and endpoint for the existing MySQL-compatible database.

The image defaults `APP_ENV=production`, `APP_DEBUG=false`, and `DB_CONNECTION=mysql`. Do not set `DB_URL` unless intentionally using Laravel's URL-based MySQL configuration. The container does not run migrations or seeders; handle schema changes separately when explicitly approved.
