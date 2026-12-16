<?php

namespace Tests\Feature;

use App\Support\DatabaseUnavailable;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use PDOException;
use RuntimeException;
use Tests\TestCase;

class DatabaseUnavailableTest extends TestCase
{
    private function connectionFailure(string $message): QueryException
    {
        return new QueryException('mysql', 'select * from `categories`', [], new PDOException($message));
    }

    /** Points the default connection at a MySQL port where nothing listens. */
    private function makeDatabaseUnreachable(): void
    {
        config([
            'database.connections.unreachable' => [
                'driver' => 'mysql',
                'host' => '127.0.0.1',
                'port' => 1,
                'database' => 'x',
                'username' => 'x',
                'password' => 'x',
                'options' => [\PDO::ATTR_TIMEOUT => 2],
            ],
            'database.default' => 'unreachable',
        ]);
        DB::purge('unreachable');
    }

    public function test_api_returns_503_without_details_when_the_database_is_unreachable(): void
    {
        $this->makeDatabaseUnreachable();

        $response = $this->getJson('/api/categories')
            ->assertStatus(503)
            ->assertHeader('Retry-After', '30')
            ->assertExactJson(['message' => 'Shërbimi është përkohësisht i padisponueshëm.']);

        $this->assertStringNotContainsString('127.0.0.1', $response->getContent());
    }

    public function test_up_does_not_depend_on_the_database(): void
    {
        $this->makeDatabaseUnreachable();

        $this->get('/up')->assertOk();
    }

    public function test_it_recognises_connection_failures_only(): void
    {
        foreach ([
            'SQLSTATE[HY000] [2002] Connection refused',
            'SQLSTATE[HY000] [2002] php_network_getaddresses: getaddrinfo for x failed',
            'SQLSTATE[HY000] [1045] Access denied for user',
            'SQLSTATE[HY000] [2026] SSL connection error: unable to get local issuer certificate',
            'SQLSTATE[HY000] [2006] MySQL server has gone away',
            'SQLSTATE[HY000] [1105] Connections using insecure transport are prohibited. See https://docs.pingcap.com/tidbcloud/',
        ] as $message) {
            $this->assertTrue(DatabaseUnavailable::causedBy($this->connectionFailure($message)), $message);
        }

        $this->assertFalse(DatabaseUnavailable::causedBy(
            $this->connectionFailure("SQLSTATE[42S02]: Base table or view not found: 1146 Table 'x' doesn't exist")
        ));
        $this->assertFalse(DatabaseUnavailable::causedBy(
            $this->connectionFailure('SQLSTATE[HY000]: General error: 1105 some other TiDB error')
        ));
        $this->assertFalse(DatabaseUnavailable::causedBy(new RuntimeException('Something else')));
    }
}
