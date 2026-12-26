FROM php:8.4-apache

ENV PORT=10000 \
    APP_ENV=production \
    APP_DEBUG=false \
    DB_CONNECTION=mysql \
    APP_MAINTENANCE_DRIVER=file \
    APP_MAINTENANCE_STORE=file \
    LOG_CHANNEL=stderr

RUN apt-get update \
    && apt-get install -y --no-install-recommends libonig-dev unzip \
    && if ! command -v usermod >/dev/null 2>&1; then apt-get install -y --no-install-recommends passwd; fi \
    && if ! getent group 1000 >/dev/null 2>&1; then groupadd -g 1000 render-secrets; fi \
    && usermod -a -G 1000 www-data \
    && docker-php-ext-install -j"$(nproc)" mbstring opcache pdo_mysql \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-progress \
    --prefer-dist \
    --no-scripts

COPY . .
COPY docker/apache-ports.conf /etc/apache2/ports.conf
COPY docker/apache-vhost.conf /etc/apache2/sites-available/000-default.conf
COPY docker/php-production.ini /usr/local/etc/php/conf.d/zz-production.ini
COPY docker/render-entrypoint.sh /usr/local/bin/render-entrypoint

RUN a2enmod rewrite headers \
    && chmod 755 /usr/local/bin/render-entrypoint \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --no-dev --optimize --no-scripts \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache

EXPOSE 10000

CMD ["render-entrypoint"]
