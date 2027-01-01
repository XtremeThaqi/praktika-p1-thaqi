<?php

use App\Http\Middleware\EnsureUserIsAdmin;
use App\Support\DatabaseUnavailable;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // No statefulApi(): every admin and auth route lives in routes/web.php and already has
        // sessions and CSRF; the public API in routes/api.php stays stateless (no session rows).
        $middleware->alias(['admin' => EnsureUserIsAdmin::class]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $request->is('api/*') || $request->expectsJson());
        $exceptions->render(function (NotFoundHttpException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Burimi nuk u gjet.'], 404);
            }
        });
        // Framework errors otherwise answer in English and, for 405, name the route.
        // The admin panel addresses the user formally, the public site informally.
        $exceptions->render(function (AuthenticationException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Duhet të hyni në panel.'], 401);
            }
        });
        $exceptions->render(function (AccessDeniedHttpException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(
                    ['message' => 'Nuk keni leje për këtë veprim.'],
                    403,
                    $exception->getHeaders()
                );
            }
        });
        $exceptions->render(function (MethodNotAllowedHttpException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Ky veprim nuk lejohet.'], 405, $exception->getHeaders());
            }
        });
        $exceptions->render(function (ThrottleRequestsException $exception, Request $request) {
            if ($request->is('api/*')) {
                $message = $request->is('api/admin/*')
                    ? 'Shumë kërkesa. Provoni përsëri pas pak.'
                    : 'Shumë kërkesa. Provo përsëri pas pak.';

                return response()->json(['message' => $message], 429, $exception->getHeaders());
            }
        });
        $exceptions->render(function (HttpException $exception, Request $request) {
            if ($request->is('api/*') && $exception->getStatusCode() === 419) {
                return response()->json([
                    'message' => 'Sesioni ka skaduar. Rifreskoni faqen dhe provoni përsëri.',
                ], 419);
            }
        });
        // An unreachable database is an outage, not a server bug: answer 503 without connection details.
        $exceptions->render(function (Throwable $exception, Request $request) {
            if ($request->is('api/*') && DatabaseUnavailable::causedBy($exception)) {
                return response()->json(
                    ['message' => 'Shërbimi është përkohësisht i padisponueshëm.'],
                    503,
                    ['Retry-After' => '30']
                );
            }
        });
    })->create();
