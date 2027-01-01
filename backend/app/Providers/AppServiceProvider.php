<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Behind Vercel and Render all visitors have the same proxy address. With a limit only
        // per address, one person could block the login for everyone, so we also use the email.
        // We don't trust X-Forwarded-For: an attacker could change it to get new attempts.
        RateLimiter::for('admin-login', function (Request $request) {
            $email = $request->input('email');

            return Limit::perMinute(5)
                ->by(Str::lower(trim(is_string($email) ? $email : '')).'|'.$request->ip());
        });
    }
}
