<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class AdminLoginThrottleTest extends TestCase
{
    use RefreshDatabase;

    private function attempt(string $email, array $server = []): TestResponse
    {
        return $this->withServerVariables($server)
            ->postJson('/api/admin/login', ['email' => $email, 'password' => 'gabim']);
    }

    public function test_limit_applies_per_email_so_one_account_cannot_lock_out_others(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->attempt('sulmues@example.test')->assertUnprocessable();
        }

        $this->attempt('sulmues@example.test')->assertStatus(429)
            ->assertExactJson(['message' => 'Shumë kërkesa. Provoni përsëri pas pak.'])
            ->assertHeader('Retry-After');
        $this->attempt('SULMUES@example.test ')->assertStatus(429);

        // Every request arrives from the same proxy address in production; another
        // administrator must still be able to sign in.
        $this->attempt('admin@example.test')->assertUnprocessable();
    }

    public function test_forged_forwarded_for_header_does_not_reset_the_limit(): void
    {
        $proxy = ['REMOTE_ADDR' => '10.201.4.7'];
        for ($i = 0; $i < 5; $i++) {
            $this->attempt('admin@example.test', $proxy + ['HTTP_X_FORWARDED_FOR' => "198.51.100.$i"])
                ->assertUnprocessable();
        }

        $this->attempt('admin@example.test', $proxy + ['HTTP_X_FORWARDED_FOR' => '198.51.100.99'])
            ->assertStatus(429);
    }

    public function test_non_string_email_is_rejected_without_a_server_error(): void
    {
        $this->postJson('/api/admin/login', ['email' => ['a@example.test'], 'password' => 'gabim'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Emaili nuk është i vlefshëm.');
    }
}
