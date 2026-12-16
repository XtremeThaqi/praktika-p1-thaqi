<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Behind Vercel and Render every request reaches Laravel from the same proxy
        // address, so an IP-only key would make one shared bucket for all visitors.
        // Keying on the email limits guessing per account without letting one person
        // lock everyone out. X-Forwarded-For is not trusted, so it cannot reset the key.
        RateLimiter::for('admin-login', function (Request $request) {
            $email = $request->input('email');

            return Limit::perMinute(5)
                ->by(Str::lower(trim(is_string($email) ? $email : '')).'|'.$request->ip());
        });
    }
}
