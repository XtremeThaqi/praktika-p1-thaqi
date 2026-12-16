#!/bin/sh
# Runs render-start.sh with stub `php` and `apache2-foreground` commands to check
# the database CA handling and that Apache always starts.
# Usage (from backend/): sh tests/deploy/render-start.test.sh
set -u

here=$(cd "$(dirname "$0")" && pwd)
script="$here/../../render-start.sh"
work=$(mktemp -d)
legacy_ca=/tmp/render-start-test-aiven-ca.pem
trap 'rm -rf "$work"; rm -f /tmp/db-ca.pem "$legacy_ca"' EXIT

mkdir -p "$work/bin"
cat > "$work/bin/php" <<'STUB'
#!/bin/sh
echo "php $*" >> "$STUB_LOG"
exit "${STUB_PHP_EXIT:-0}"
STUB
cat > "$work/bin/apache2-foreground" <<'STUB'
#!/bin/sh
echo "apache MYSQL_ATTR_SSL_CA=${MYSQL_ATTR_SSL_CA:-<unset>}" >> "$STUB_LOG"
STUB
chmod +x "$work/bin/php" "$work/bin/apache2-foreground"
printf 'system bundle\n' > "$work/system.crt"
pem='-----BEGIN CERTIFICATE-----
MIIBtest
-----END CERTIFICATE-----'
pem_b64=$(printf '%s\n' "$pem" | base64 | tr -d '\n')

failures=0
ok() { echo "ok - $1"; }
not_ok() { echo "not ok - $1"; failures=$((failures + 1)); sed 's/^/    | /' "$work/out" "$work/log"; }
check() { if eval "$2"; then ok "$1"; else not_ok "$1"; fi; }

# run <env assignments...>: runs the start script in a clean environment.
run() {
    : > "$work/log"
    printf 'Listen 80\n' > "$work/ports.conf"
    printf '<VirtualHost *:80>\n' > "$work/site.conf"
    rm -f /tmp/db-ca.pem "$legacy_ca"
    env -i PATH="$work/bin:$PATH" HOME="${HOME:-/tmp}" STUB_LOG="$work/log" \
        APACHE_PORTS_CONF="$work/ports.conf" APACHE_SITE_CONF="$work/site.conf" \
        PORT=10000 "$@" sh "$script" > "$work/out" 2>&1
    status=$?
}

echo "# no CA variable, image default bundle (the current Render setup)"
run MYSQL_ATTR_SSL_CA="$work/system.crt"
check "exits cleanly" '[ "$status" -eq 0 ]'
check "runs migrations and the admin bootstrap" 'grep -q "php artisan migrate --force --no-interaction" "$work/log" && grep -q "admin:bootstrap-if-missing" "$work/log"'
check "starts Apache with the system bundle unchanged" 'grep -qx "apache MYSQL_ATTR_SSL_CA=$work/system.crt" "$work/log"'
check "logs no error" '! grep -q "ERROR" "$work/out"'
check "writes no CA file" '[ ! -e /tmp/db-ca.pem ]'
check "binds Apache to PORT" 'grep -qx "Listen 10000" "$work/ports.conf" && grep -q ":10000>" "$work/site.conf"'

echo "# no CA variable and MYSQL_ATTR_SSL_CA unset"
run
check "starts Apache" 'grep -qx "apache MYSQL_ATTR_SSL_CA=<unset>" "$work/log"'
check "logs no error" '! grep -q "ERROR" "$work/out"'

echo "# DB_CA_CERT_B64 with the image default bundle"
run DB_CA_CERT_B64="$pem_b64" MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt
check "writes the certificate to /tmp/db-ca.pem" '[ "$(cat /tmp/db-ca.pem)" = "$pem" ]'
check "points MYSQL_ATTR_SSL_CA at it" 'grep -qx "apache MYSQL_ATTR_SSL_CA=/tmp/db-ca.pem" "$work/log"'
check "logs no error" '! grep -q "ERROR" "$work/out"'

echo "# deprecated AIVEN_CA_CERT_B64 with the old MYSQL_ATTR_SSL_CA path"
run AIVEN_CA_CERT_B64="$pem_b64" MYSQL_ATTR_SSL_CA="$legacy_ca"
check "writes to the configured /tmp path" '[ "$(cat "$legacy_ca")" = "$pem" ]'
check "keeps MYSQL_ATTR_SSL_CA" 'grep -qx "apache MYSQL_ATTR_SSL_CA=$legacy_ca" "$work/log"'
check "warns that the name is deprecated" 'grep -q "AIVEN_CA_CERT_B64 is deprecated" "$work/out"'

echo "# CA variable that is not base64"
run DB_CA_CERT_B64='not base64 !!' MYSQL_ATTR_SSL_CA="$work/system.crt"
check "logs an error" 'grep -q "DB_CA_CERT_B64 is set but is not valid base64" "$work/out"'
check "leaves no CA file and keeps the bundle" '[ ! -e /tmp/db-ca.pem ] && grep -qx "apache MYSQL_ATTR_SSL_CA=$work/system.crt" "$work/log"'

echo "# migrations fail"
run STUB_PHP_EXIT=1 MYSQL_ATTR_SSL_CA="$work/system.crt"
check "still starts Apache" 'grep -q "^apache " "$work/log"'
check "logs the failure" 'grep -q "Migrations failed" "$work/out"'

if [ "$failures" -eq 0 ]; then echo "# all checks passed"; else echo "# $failures check(s) failed"; fi
[ "$failures" -eq 0 ]
