# Render deployment

Create a Render Web Service from this repository and set its **Root Directory** to `workzen/workzen-api`. Select the Docker runtime and use the included `Dockerfile`. The image serves Laravel from `public/` through Apache and listens on Render's `PORT` (defaulting to `10000` for local container use). Set the Render health check path to `/api/health`.

Configure these values in the Render service's environment settings:

- `APP_KEY`: a newly generated Laravel application key; keep it in Render, not in the repository.
- `APP_URL`: the public URL of this API service.
- `FRONTEND_URL`: the deployed frontend's origin, including its scheme and hostname, for CORS.
- `DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`: connection settings and credentials for the Raff MySQL 8.4 database.
- `MYSQL_ATTR_SSL_CA`: `/etc/secrets/raff-mysql-ca.pem`, pointing to the CA certificate file described below.

Add Raff's CA certificate (PEM format) to the Render service as a Secret File named `raff-mysql-ca.pem`; Render mounts Secret Files under `/etc/secrets/`. When `MYSQL_ATTR_SSL_CA` is set, PDO MySQL enables TLS and verifies the server certificate. The container refuses to start if a required environment variable or readable CA file is missing, preventing PDO from silently using a non-TLS connection.

The file currently found on the development machine, `raff-mysql-ca.pem.cer`, is a self-signed end-entity server certificate, not a conventional CA certificate; Windows reports it as an untrusted root. Use it as `MYSQL_ATTR_SSL_CA` only if Raff explicitly confirms it is the intended trust certificate. Otherwise, obtain Raff's CA certificate before deployment. Its SAN includes `gvlpinha.public.db.raffusercloud.com`; the configured `DB_HOST` must match a SAN for hostname verification. Leave the SSL variables blank in local `.env` files to keep using the existing local MySQL configuration.

If Raff specifically requires mutual TLS, also upload its client certificate and private key as Secret Files and set `MYSQL_ATTR_SSL_CERT` and `MYSQL_ATTR_SSL_KEY` to their `/etc/secrets/` paths. Set `MYSQL_ATTR_SSL_CIPHER` only if Raff specifies a cipher. Never commit certificate or key files.

The image defaults `APP_ENV=production`, `APP_DEBUG=false`, and `DB_CONNECTION=mysql`. Do not set `DB_URL` unless intentionally using Laravel's URL-based MySQL configuration. The container does not run migrations or seeders; handle schema changes separately when explicitly approved.
