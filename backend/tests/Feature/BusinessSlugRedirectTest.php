<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\BusinessSlugRedirect;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BusinessSlugRedirectTest extends TestCase
{
    use RefreshDatabase;

    public function test_old_slug_redirects_permanently_to_the_current_profile(): void
    {
        $business = Business::create(['name' => 'Kafja te Bliri', 'slug' => 'demo-biznes-01', 'status' => 'published']);
        $business->update(['slug' => 'kafja-te-bliri']);

        $this->getJson('/api/businesses/demo-biznes-01')
            ->assertStatus(301)
            ->assertHeader('Location', '/api/businesses/kafja-te-bliri')
            ->assertExactJson(['slug' => 'kafja-te-bliri']);
        $this->getJson('/api/businesses/kafja-te-bliri')->assertOk()
            ->assertJsonPath('data.slug', 'kafja-te-bliri')
            ->assertJsonPath('data.name', 'Kafja te Bliri');
    }

    public function test_every_earlier_slug_points_straight_at_the_latest_one(): void
    {
        $business = Business::create(['name' => 'Studio', 'slug' => 'a', 'status' => 'published']);
        $business->update(['slug' => 'b']);
        $business->update(['slug' => 'c']);

        foreach (['a', 'b'] as $old) {
            $this->getJson('/api/businesses/'.$old)->assertStatus(301)->assertHeader('Location', '/api/businesses/c');
        }
        $this->assertSame(['a', 'b'], $business->slugRedirects()->orderBy('old_slug')->pluck('old_slug')->all());
    }

    public function test_returning_to_an_old_slug_removes_its_redirect(): void
    {
        $business = Business::create(['name' => 'Studio', 'slug' => 'a', 'status' => 'published']);
        $business->update(['slug' => 'b']);
        $business->update(['slug' => 'a']);

        $this->getJson('/api/businesses/a')->assertOk()->assertJsonPath('data.slug', 'a');
        $this->getJson('/api/businesses/b')->assertStatus(301)->assertHeader('Location', '/api/businesses/a');
        $this->assertSame(['b'], BusinessSlugRedirect::pluck('old_slug')->all());
    }

    public function test_old_slug_of_a_draft_or_archived_business_is_the_usual_404(): void
    {
        foreach (['draft', 'archived'] as $status) {
            $business = Business::create(['name' => $status, 'slug' => 'old-'.$status, 'status' => 'published']);
            $business->update(['slug' => 'new-'.$status]);
            $business->update(['status' => $status]);

            $this->getJson('/api/businesses/old-'.$status)->assertNotFound()
                ->assertExactJson(['message' => 'Burimi nuk u gjet.']);
        }
        $this->getJson('/api/businesses/never-existed')->assertNotFound()
            ->assertExactJson(['message' => 'Burimi nuk u gjet.']);
    }

    public function test_a_new_business_does_not_take_over_an_old_slug(): void
    {
        $business = Business::create(['name' => 'Furra', 'slug' => 'furra', 'status' => 'published']);
        $business->update(['slug' => 'furra-e-re']);
        $this->actingAs(User::factory()->create(['is_admin' => true]));

        $this->postJson('/api/admin/businesses', ['name' => 'Furra'])->assertCreated()
            ->assertJsonPath('data.slug', 'furra-2');
        $this->getJson('/api/businesses/furra')->assertStatus(301)
            ->assertHeader('Location', '/api/businesses/furra-e-re');
    }

    public function test_deleting_a_business_deletes_its_redirects(): void
    {
        $business = Business::create(['name' => 'Studio', 'slug' => 'a', 'status' => 'published']);
        $business->update(['slug' => 'b']);
        $business->delete();

        $this->assertSame(0, BusinessSlugRedirect::count());
    }
}
