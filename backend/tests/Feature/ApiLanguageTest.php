<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class ApiLanguageTest extends TestCase
{
    use RefreshDatabase;

    private const ENGLISH = '/\b(the|field|must|selected|invalid|unauthenticated|unauthorized|method|attempts|token)\b/i';

    private function admin(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
    }

    /** @return list<string> */
    private function messages(TestResponse $response): array
    {
        return [$response->json('message'), ...Arr::flatten($response->json('errors') ?? [])];
    }

    private function assertAlbanian(TestResponse $response): void
    {
        foreach ($this->messages($response) as $message) {
            $this->assertDoesNotMatchRegularExpression(self::ENGLISH, $message);
        }
    }

    public function test_business_validation_errors_are_in_albanian(): void
    {
        $this->seed();
        $this->admin();
        $business = Business::where('status', 'draft')->firstOrFail();

        $response = $this->putJson("/api/admin/businesses/{$business->id}", [
            'name' => '',
            'email' => 'jo-email',
            'website' => 'ftp://example.test',
            'latitude' => 'abc',
            'longitude' => 21.1,
            'hours' => [['day_of_week' => 9, 'is_closed' => false, 'opens_at' => '25:00', 'closes_at' => '10:00']],
        ])->assertUnprocessable();

        $response->assertJsonPath('errors.name.0', 'Emri kërkohet.')
            ->assertJsonPath('errors.email.0', 'Emaili nuk është i vlefshëm.')
            ->assertJsonPath('errors.website.0', 'Website duhet të fillojë me http:// ose https://.')
            ->assertJsonPath('errors.latitude.0', 'Gjerësia gjeografike duhet të jetë numër.')
            ->assertJsonPath('errors', fn (array $errors) => $errors['hours.0.day_of_week'][0]
                === 'Dita duhet të jetë nga 0 deri në 6.'
                && $errors['hours.0.opens_at'][0] === 'Ora e hapjes duhet të ketë formatin OO:MM.');
        $this->assertAlbanian($response);
    }

    public function test_advertisement_and_taxonomy_validation_errors_are_in_albanian(): void
    {
        $this->seed();
        $this->admin();

        $response = $this->postJson('/api/admin/advertisements', [
            'business_id' => Business::where('status', 'published')->value('id'),
            'placement' => 'home_banner',
            'alt_text' => 'ab',
            'starts_at_local' => '2026-12-01T10:00',
            'ends_at_local' => '2026-12-01',
            'priority' => 99999,
        ])->assertUnprocessable();
        $response->assertJsonPath('errors.alt_text.0', 'Teksti alternativ duhet të ketë të paktën 3 karaktere.')
            ->assertJsonPath('errors.ends_at_local.0', 'Mbarimi nuk ka formatin e duhur të datës dhe orës.')
            ->assertJsonPath('errors.priority.0', 'Prioriteti duhet të jetë nga 0 deri në 65535.');
        $this->assertAlbanian($response);

        $response = $this->postJson('/api/admin/categories', ['name' => 'a'])->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'Emri duhet të ketë të paktën 2 karaktere.');
        $this->assertAlbanian($response);
    }

    public function test_public_filter_with_unknown_slug_answers_in_albanian(): void
    {
        $this->seed();

        $response = $this->getJson('/api/businesses?category=nuk-ekziston&service=nuk-ekziston')->assertUnprocessable()
            ->assertJsonPath('errors.category.0', 'Kategoria e zgjedhur nuk ekziston.')
            ->assertJsonPath('errors.service.0', 'Shërbimi i zgjedhur nuk ekziston.');
        $this->assertAlbanian($response);
    }

    public function test_framework_errors_are_in_albanian_and_reveal_no_routes(): void
    {
        $response = $this->postJson('/api/businesses')->assertStatus(405)
            ->assertJsonPath('message', 'Ky veprim nuk lejohet.')
            ->assertHeader('Allow');
        $this->assertStringNotContainsString('api/businesses', $response->getContent());

        $this->getJson('/api/admin/dashboard')->assertUnauthorized()
            ->assertExactJson(['message' => 'Duhet të hyni në panel.']);

        Route::get('api/__test/csrf', fn () => throw new TokenMismatchException('CSRF token mismatch.'));
        Route::get('api/__test/forbidden', fn () => throw new AuthorizationException);
        $this->getJson('/api/__test/csrf')->assertStatus(419)
            ->assertExactJson(['message' => 'Sesioni ka skaduar. Rifreskoni faqen dhe provoni përsëri.']);
        $this->getJson('/api/__test/forbidden')->assertForbidden()
            ->assertExactJson(['message' => 'Nuk keni leje për këtë veprim.']);
    }

    public function test_admin_forbidden_message_from_the_application_is_kept(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => false]));

        $this->getJson('/api/admin/dashboard')->assertForbidden()
            ->assertJsonPath('message', 'Nuk keni qasje në administrim.');
    }

    public function test_throttled_public_requests_answer_informally_and_keep_retry_headers(): void
    {
        Route::middleware('throttle:1,1')->get('api/__test/throttled', fn () => ['ok' => true]);

        $this->getJson('/api/__test/throttled')->assertOk();
        $this->getJson('/api/__test/throttled')->assertStatus(429)
            ->assertExactJson(['message' => 'Shumë kërkesa. Provo përsëri pas pak.'])
            ->assertHeader('Retry-After');
    }
}
