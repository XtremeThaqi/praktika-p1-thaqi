<?php

use App\Http\Middleware\EnsureUserIsAdmin;
use App\Support\DatabaseUnavailable;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->statefulApi();
        $middleware->alias(['admin' => EnsureUserIsAdmin::class]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $request->is('api/*') || $request->expectsJson());
        $exceptions->render(function (NotFoundHttpException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Burimi nuk u gjet.'], 404);
            }
        });
        // An unreachable database is an outage, not a server bug: answer 503 without connection details.
        $exceptions->render(function (Throwable $exception, Request $request) {
            if ($request->is('api/*') && DatabaseUnavailable::causedBy($exception)) {
                return response()->json(['message' => 'Shërbimi është përkohësisht i padisponueshëm.'], 503, ['Retry-After' => '30']);
            }
        });
    })->create();
