<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StatelessPublicApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_api_requests_from_the_site_do_not_start_a_session(): void
    {
        config(['sanctum.stateful' => ['127.0.0.1:5173']]);

        $response = $this->withHeader('Referer', 'http://127.0.0.1:5173/bizneset')
            ->getJson('/api/businesses')
            ->assertOk();

        $response->assertCookieMissing(config('session.cookie'));
        $response->assertCookieMissing('XSRF-TOKEN');
    }

    public function test_admin_session_flow_still_works_through_web_routes(): void
    {
        config(['sanctum.stateful' => ['127.0.0.1:5173']]);
        $password = bin2hex(random_bytes(12));
        $admin = User::factory()->create(['password' => $password, 'is_admin' => true]);
        $site = ['Referer' => 'http://127.0.0.1:5173/admin/login', 'Origin' => 'http://127.0.0.1:5173'];

        $this->withHeaders($site)->get('/sanctum/csrf-cookie')->assertNoContent()->assertCookie('XSRF-TOKEN');
        $this->withHeaders($site)->postJson('/api/admin/login', ['email' => $admin->email, 'password' => $password])
            ->assertOk()->assertCookie(config('session.cookie'));
        $this->withHeaders($site)->getJson('/api/admin/me')->assertOk()->assertJsonPath('user.email', $admin->email);
        $this->withHeaders($site)->postJson('/api/admin/logout')->assertOk();
        $this->withHeaders($site)->getJson('/api/admin/me')->assertUnauthorized();
    }
}
