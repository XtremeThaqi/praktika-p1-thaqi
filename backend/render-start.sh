#!/bin/sh
# Render start command. Apache must always start, even when the database is
# unreachable: /up then still answers 200 and the API answers 503 until the
# database comes back. Database steps are bounded by timeouts and their
# failures are logged, never fatal.
set -u

log() { printf '[render-start] %s\n' "$*"; }
err() { printf '[render-start] ERROR: %s\n' "$*" >&2; }

# TLS: the image sets MYSQL_ATTR_SSL_CA to the system CA bundle, which is all a
# provider with a publicly signed certificate (e.g. TiDB Cloud) needs; with no
# CA variable set nothing below runs. Optional, for a provider with a private
# CA: pass the certificate base64-encoded in DB_CA_CERT_B64. It is written to
# /tmp/db-ca.pem (or to MYSQL_ATTR_SSL_CA when that names a file under /tmp) and
# MYSQL_ATTR_SSL_CA is pointed at it. AIVEN_CA_CERT_B64 is still read as a
# deprecated fallback name.
ca_var=DB_CA_CERT_B64
ca_b64="${DB_CA_CERT_B64:-}"
if [ -z "$ca_b64" ] && [ -n "${AIVEN_CA_CERT_B64:-}" ]; then
    ca_var=AIVEN_CA_CERT_B64
    ca_b64="$AIVEN_CA_CERT_B64"
    log "AIVEN_CA_CERT_B64 is deprecated; rename it to DB_CA_CERT_B64."
fi
if [ -n "$ca_b64" ]; then
    # Only ever write under /tmp: never overwrite the system bundle or a mounted file.
    ca_file="${MYSQL_ATTR_SSL_CA:-}"
    case "$ca_file" in
        /tmp/?*) ;;
        *) ca_file=/tmp/db-ca.pem ;;
    esac
    if printf '%s' "$ca_b64" | base64 -d > "$ca_file" 2>/dev/null && [ -s "$ca_file" ]; then
        chmod 0644 "$ca_file"
        export MYSQL_ATTR_SSL_CA="$ca_file"
        log "Wrote CA certificate from $ca_var to $ca_file."
    else
        err "$ca_var is set but is not valid base64; ignoring it."
        rm -f "$ca_file"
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
apache_ports_conf="${APACHE_PORTS_CONF:-/etc/apache2/ports.conf}"
apache_site_conf="${APACHE_SITE_CONF:-/etc/apache2/sites-available/000-default.conf}"
sed -i "s/^Listen 80$/Listen ${port}/" "$apache_ports_conf"
sed -i "s/:80>/:${port}>/" "$apache_site_conf"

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
