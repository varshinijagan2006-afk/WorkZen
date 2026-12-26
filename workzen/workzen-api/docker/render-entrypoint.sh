#!/bin/sh
set -eu

: "${APP_KEY:?APP_KEY is required}"
: "${APP_URL:?APP_URL is required}"
: "${FRONTEND_URL:?FRONTEND_URL is required}"
: "${DB_CONNECTION:?DB_CONNECTION is required}"
: "${DB_HOST:?DB_HOST is required}"
: "${DB_PORT:?DB_PORT is required}"
: "${DB_DATABASE:?DB_DATABASE is required}"
: "${DB_USERNAME:?DB_USERNAME is required}"
: "${DB_PASSWORD:?DB_PASSWORD is required}"
: "${MYSQL_ATTR_SSL_CA:?MYSQL_ATTR_SSL_CA must point to a CA certificate file}"

if [ "$DB_CONNECTION" != "mysql" ]; then
    echo "DB_CONNECTION must be mysql for the Render deployment." >&2
    exit 1
fi

if [ ! -r "$MYSQL_ATTR_SSL_CA" ]; then
    echo "MYSQL_ATTR_SSL_CA is not a readable file: $MYSQL_ATTR_SSL_CA" >&2
    exit 1
fi

exec apache2-foreground
