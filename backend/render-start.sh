#!/bin/sh
# Render start command. Apache must always start, even when the database is
# unreachable: /up then still answers 200 and the API answers 503 until the
# database comes back. Database steps are bounded by timeouts and their
# failures are logged, never fatal.
set -u

log() { printf '[render-start] %s\n' "$*"; }
err() { printf '[render-start] ERROR: %s\n' "$*" >&2; }

# TLS: the image sets MYSQL_ATTR_SSL_CA to the system CA bundle, which is all a
# provider with a publicly signed certificate (e.g. TiDB Cloud) needs.
# Optional, for a provider with a private CA: pass it base64-encoded in
# AIVEN_CA_CERT_B64 and set MYSQL_ATTR_SSL_CA=/tmp/aiven-ca.pem.
if [ -n "${AIVEN_CA_CERT_B64:-}" ]; then
    if printf '%s' "$AIVEN_CA_CERT_B64" | base64 -d > /tmp/aiven-ca.pem 2>/dev/null \
        && [ -s /tmp/aiven-ca.pem ]; then
        chmod 0644 /tmp/aiven-ca.pem
        log "Wrote CA certificate from AIVEN_CA_CERT_B64 to /tmp/aiven-ca.pem."
    else
        err "AIVEN_CA_CERT_B64 is set but is not valid base64; ignoring it."
        rm -f /tmp/aiven-ca.pem
    fi
fi

if [ -n "${MYSQL_ATTR_SSL_CA:-}" ] && [ ! -s "$MYSQL_ATTR_SSL_CA" ]; then
    err "MYSQL_ATTR_SSL_CA points to a missing or empty file ($MYSQL_ATTR_SSL_CA); database connections will fail until it is fixed."
fi

# Bind Apache to Render's port before anything that can be slow.
port="${PORT:-10000}"
case "$port" in
    ''|*[!0-9]*) err "Invalid PORT '$port'; falling back to 10000."; port=10000 ;;
esac
sed -i "s/^Listen 80$/Listen ${port}/" /etc/apache2/ports.conf
sed -i "s/:80>/:${port}>/" /etc/apache2/sites-available/000-default.conf

# Runs an artisan command with a hard time limit. Returns its exit status
# (124 when the limit was hit).
run_bounded() {
    limit="$1"; shift
    timeout --kill-after=5 "$limit" php artisan "$@"
}

db_timeout="${DB_STARTUP_TIMEOUT:-90}"
case "$db_timeout" in
    ''|*[!0-9]*) db_timeout=90 ;;
esac

# Free Render services do not support pre-deploy commands.
# Migrations are idempotent, and sample data is only inserted into an empty catalogue.
log "Running migrations (limit ${db_timeout}s)..."
run_bounded "$db_timeout" migrate --force --no-interaction
status=$?

if [ "$status" -eq 0 ]; then
    log "Migrations finished."

    if [ "${SEED_DEMO_IF_EMPTY:-false}" = "true" ]; then
        run_bounded "$db_timeout" demo:seed-if-empty \
            || err "demo:seed-if-empty failed or timed out (exit $?); continuing."
    fi

    run_bounded "$db_timeout" admin:bootstrap-if-missing \
        || err "admin:bootstrap-if-missing failed or timed out (exit $?); continuing."
elif [ "$status" -eq 124 ] || [ "$status" -eq 137 ]; then
    err "Migrations timed out after ${db_timeout}s: the database at ${DB_HOST:-<unset>}:${DB_PORT:-3306} is unreachable or too slow. Starting Apache anyway; the API will return 503 until the database is reachable. Redeploy to retry migrations."
else
    err "Migrations failed (exit $status); see the output above. Starting Apache anyway; the API will return 503 while the database is unavailable. Redeploy to retry migrations."
fi

log "Starting Apache on port ${port}."
exec apache2-foreground
