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

# TEMPORARY: remove this migration-status diagnostic after production troubleshooting.
trap '' PIPE
log_migration_diagnostic() {
    printf '%s\n' "$1" || :
}

if table_diagnostic_output=$(php -d display_errors=0 -d log_errors=0 -r '
$initialBufferLevel = ob_get_level();
ob_start();
try {
    $projectRoot = getcwd();
    require $projectRoot . "/vendor/autoload.php";
    $app = require $projectRoot . "/bootstrap/app.php";
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

    $rows = Illuminate\Support\Facades\DB::connection("mysql")->select("SHOW TABLES");
    $tables = [];
    foreach ($rows as $row) {
        $values = array_values((array) $row);
        if (!isset($values[0]) || !is_string($values[0])) {
            throw new RuntimeException("Unexpected SHOW TABLES result.");
        }
        $tables[] = $values[0];
    }

    while (ob_get_level() > $initialBufferLevel) {
        ob_end_clean();
    }

    $result = json_encode(
        ["tables" => $tables, "count" => count($tables)],
        JSON_INVALID_UTF8_SUBSTITUTE
    );
    if ($result === false) {
        throw new RuntimeException("Unable to encode table list.");
    }
    echo $result . PHP_EOL;
} catch (Throwable $exception) {
    while (ob_get_level() > $initialBufferLevel) {
        ob_end_clean();
    }

    $errorCode = "";
    $errorText = "";
    for ($error = $exception; $error !== null; $error = $error->getPrevious()) {
        $errorText .= " " . strtolower($error->getMessage());
        if ($error instanceof PDOException && isset($error->errorInfo[1])) {
            $errorCode = (string) $error->errorInfo[1];
        } elseif ($errorCode === "" && is_numeric($error->getCode())) {
            $errorCode = (string) $error->getCode();
        }
    }

    if ($errorCode === "1045" || strpos($errorText, "access denied for user") !== false) {
        $category = "credentials_rejected";
    } elseif (
        $errorCode === "2026"
        || strpos($errorText, "ssl") !== false
        || strpos($errorText, "tls") !== false
        || strpos($errorText, "certificate") !== false
    ) {
        $category = "tls_failure";
    } elseif ($errorCode === "1049" || strpos($errorText, "unknown database") !== false) {
        $category = "database_not_found";
    } elseif (
        $errorCode === "2005"
        || strpos($errorText, "getaddrinfo") !== false
        || strpos($errorText, "unknown mysql server host") !== false
    ) {
        $category = "host_resolution_failure";
    } elseif (
        in_array($errorCode, ["2002", "2003", "2006", "2013"], true)
        || strpos($errorText, "connection refused") !== false
        || strpos($errorText, "timed out") !== false
        || strpos($errorText, "can.t connect to mysql") !== false
    ) {
        $category = "connection_failure";
    } else {
        $category = "database_diagnostic_failure";
    }

    echo "ERROR_CATEGORY=$category" . PHP_EOL;
}
' 2>/dev/null); then
    if [ -n "$table_diagnostic_output" ]; then
        log_migration_diagnostic "$table_diagnostic_output"
    else
        log_migration_diagnostic "ERROR_CATEGORY=database_diagnostic_failure"
    fi
else
    log_migration_diagnostic "ERROR_CATEGORY=database_diagnostic_failure"
fi

log_migration_diagnostic "=== TEMPORARY MIGRATION STATUS DIAGNOSTIC START ==="
if diagnostic_output=$(php artisan migrate:status --database=mysql --no-ansi 2>&1); then
    diagnostic_status=0
else
    diagnostic_status=$?
fi

if sanitized_output=$(printf '%s\n' "$diagnostic_output" | DIAGNOSTIC_STATUS="$diagnostic_status" php -r '
$environment = getenv();
if (!is_array($environment)) {
    exit(1);
}

$redactions = [];
foreach ($environment as $name => $value) {
    if (
        strpos($name, "DB_") === 0
        || strpos($name, "MYSQL_ATTR_SSL_") === 0
        || in_array($name, [
            "APP_KEY",
            "AWS_ACCESS_KEY_ID",
            "AWS_SECRET_ACCESS_KEY",
            "MAIL_PASSWORD",
            "REDIS_PASSWORD",
        ], true)
    ) {
        $redactions[] = $value;
    }
}

$dbUrl = $environment["DB_URL"] ?? "";
if ($dbUrl !== "") {
    $parts = @parse_url($dbUrl);
    if ($parts === false) {
        exit(1);
    }

    foreach (["user", "pass", "host", "port", "path", "query", "fragment"] as $component) {
        if (isset($parts[$component])) {
            $value = (string) $parts[$component];
            $decodedValue = rawurldecode($value);
            $redactions[] = $value;
            $redactions[] = $decodedValue;
            $redactions[] = rawurlencode($decodedValue);
            $redactions[] = urlencode($decodedValue);
        }
    }

    if (isset($parts["query"])) {
        parse_str($parts["query"], $query);
        array_walk_recursive($query, static function ($value) use (&$redactions) {
            if (is_scalar($value)) {
                $redactions[] = (string) $value;
            }
        });
    }
}

$output = stream_get_contents(STDIN);
foreach (array_unique(array_filter($redactions, static function ($value) {
    return is_string($value) && $value !== "";
})) as $secret) {
    $output = str_replace($secret, "[REDACTED]", $output);
}

if (getenv("DIAGNOSTIC_STATUS") === "0") {
    fwrite(STDOUT, $output);
    exit(0);
}

$sqlState = "unavailable";
$errorCode = "unavailable";
if (preg_match("/SQLSTATE\\[([A-Z0-9]{5})\\](?:\\s+\\[(\\d+)\\])?/i", $output, $matches)) {
    $sqlState = strtoupper($matches[1]);
    if (isset($matches[2])) {
        $errorCode = $matches[2];
    }
}

$lowerOutput = strtolower($output);
if (strpos($lowerOutput, "access denied for user") !== false || $errorCode === "1045") {
    $message = "MySQL rejected the connection credentials; values redacted.";
} elseif (
    strpos($lowerOutput, "ssl") !== false
    || strpos($lowerOutput, "tls") !== false
    || strpos($lowerOutput, "certificate") !== false
    || $errorCode === "2026"
) {
    $message = "MySQL TLS negotiation or certificate validation failed; details redacted.";
} elseif (strpos($lowerOutput, "unknown database") !== false || $errorCode === "1049") {
    $message = "The configured MySQL database was not found; name redacted.";
} elseif (
    strpos($lowerOutput, "getaddrinfo") !== false
    || strpos($lowerOutput, "unknown mysql server host") !== false
    || $errorCode === "2005"
) {
    $message = "MySQL host name resolution failed; host redacted.";
} elseif (
    strpos($lowerOutput, "connection refused") !== false
    || strpos($lowerOutput, "timed out") !== false
    || strpos($lowerOutput, "can.t connect to mysql") !== false
    || strpos($lowerOutput, "server has gone away") !== false
    || in_array($errorCode, ["2002", "2003", "2006", "2013"], true)
) {
    $message = "Could not establish or maintain a MySQL connection; endpoint details redacted.";
} elseif (strpos($lowerOutput, "migration table not found") !== false) {
    $message = "Laravel migration repository table is missing.";
} else {
    $message = "Database diagnostic failed; unclassified details suppressed.";
}

fwrite(STDOUT, "SQLSTATE=$sqlState; code=$errorCode; message=$message" . PHP_EOL);
' 2>/dev/null); then
    log_migration_diagnostic "$sanitized_output"
else
    log_migration_diagnostic "Migration diagnostic output suppressed because safe parsing/redaction failed."
fi

log_migration_diagnostic "=== TEMPORARY MIGRATION STATUS DIAGNOSTIC EXIT STATUS: $diagnostic_status ==="
if [ "$diagnostic_status" -ne 0 ]; then
    log_migration_diagnostic "Temporary migration-status diagnostic failed; continuing startup."
fi
log_migration_diagnostic "=== TEMPORARY MIGRATION STATUS DIAGNOSTIC END ==="

# TEMPORARY: run production migrations only when explicitly enabled.
if [ "${RUN_PRODUCTION_MIGRATIONS:-false}" = "true" ]; then
    log_migration_diagnostic "PRODUCTION MIGRATIONS STARTED"
    if migration_output=$(php artisan migrate --force --no-interaction 2>&1); then
        unset migration_output
        log_migration_diagnostic "PRODUCTION MIGRATIONS COMPLETED"
    else
        migration_status=$?
        unset migration_output
        log_migration_diagnostic "PRODUCTION MIGRATIONS FAILED (exit status: $migration_status); command output suppressed."
        trap - PIPE || :
        exit "$migration_status"
    fi
fi

# TEMPORARY: create the first production admin only when explicitly enabled.
if [ "${RUN_ADMIN_BOOTSTRAP:-false}" = "true" ]; then
    log_migration_diagnostic "ADMIN BOOTSTRAP STARTED"
    if admin_bootstrap_output=$(php artisan workzen:bootstrap-admin --no-interaction 2>&1); then
        unset admin_bootstrap_output
        log_migration_diagnostic "ADMIN BOOTSTRAP COMPLETED"
    else
        admin_bootstrap_status=$?
        unset admin_bootstrap_output
        log_migration_diagnostic "ADMIN BOOTSTRAP FAILED (exit status: $admin_bootstrap_status); command output suppressed."
        trap - PIPE || :
        exit "$admin_bootstrap_status"
    fi
fi

trap - PIPE || :
exec apache2-foreground
