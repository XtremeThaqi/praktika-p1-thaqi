<?php

// The site reaches the API through the Vercel rewrite (same origin) and the
// local Vite proxy, so browsers never need CORS. Allow cross-origin callers only
// when they are listed explicitly; the framework default was "*".
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
