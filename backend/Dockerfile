FROM php:8.3-apache-bookworm

# Laravel 12 and the application's MySQL/MariaDB connection.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates git unzip libonig-dev libzip-dev libicu-dev \
    && docker-php-ext-install -j"$(nproc)" \
        pdo_mysql mbstring bcmath intl zip opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Database TLS trusts the system CA bundle (TiDB Cloud uses a publicly signed certificate).
# For a provider with a private CA, set DB_CA_CERT_B64 instead (see render-start.sh).
ENV MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt

# Serve only Laravel's public directory, with its .htaccess rewrite rules.
# Responses do not reveal the PHP or Apache version (no X-Powered-By, Server: Apache).
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri 's!/var/www/html!/var/www/html/public!g' /etc/apache2/sites-available/*.conf \
    && printf '%s\n' \
        '<Directory /var/www/html/public>' \
        '    AllowOverride All' \
        '    Require all granted' \
        '</Directory>' > /etc/apache2/conf-available/laravel.conf \
    && a2enconf laravel \
    && sed -ri -e 's/^ServerTokens .*/ServerTokens Prod/' -e 's/^ServerSignature .*/ServerSignature Off/' \
        /etc/apache2/conf-available/security.conf \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && printf '%s\n' \
        'expose_php=Off' \
        'upload_max_filesize=6M' \
        'post_max_size=8M' \
        'memory_limit=256M' > "$PHP_INI_DIR/conf.d/laravel.ini"

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
WORKDIR /var/www/html

# Cache dependencies separately from application code.
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-scripts

COPY . .
RUN composer dump-autoload --no-dev --optimize \
    && mkdir -p storage/app/public storage/framework/cache/data \
        storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && php artisan storage:link \
    && chown -R www-data:www-data storage bootstrap/cache

# Render terminates HTTPS externally; Apache must bind to 0.0.0.0:$PORT.
EXPOSE 10000
CMD ["sh", "/var/www/html/render-start.sh"]
