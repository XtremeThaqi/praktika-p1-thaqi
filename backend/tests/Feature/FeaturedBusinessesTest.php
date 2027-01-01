<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class FeaturedBusinessesTest extends TestCase
{
    use RefreshDatabase;

    private function business(
        string $slug,
        string $status = 'published',
        bool $featured = false,
        int $daysAgo = 0
    ): Business {
        $business = Business::create([
            'name' => ucfirst($slug), 'slug' => $slug, 'status' => $status, 'is_featured' => $featured,
        ]);
        $business->forceFill(['created_at' => Carbon::now()->subDays($daysAgo)])->save();

        return $business;
    }

    public function test_featured_businesses_come_first_and_the_newest_others_fill_up_to_six(): void
    {
        $this->business('featured-old', featured: true, daysAgo: 30);
        $this->business('featured-new', featured: true, daysAgo: 1);
        $this->business('featured-draft', 'draft', featured: true);
        $this->business('featured-archived', 'archived', featured: true);
        foreach (range(1, 6) as $age) {
            $this->business('other-'.$age, daysAgo: $age * 2);
        }
        $this->business('other-draft', 'draft');

        $this->getJson('/api/featured-businesses')->assertOk()
            ->assertJsonCount(6, 'data')
            ->assertJsonPath('data.*.slug', ['featured-new', 'featured-old', 'other-1', 'other-2', 'other-3', 'other-4'])
            ->assertJsonPath('data.0.is_featured', true);
    }

    public function test_only_six_featured_businesses_are_returned_newest_first(): void
    {
        foreach (range(1, 8) as $age) {
            $this->business('featured-'.$age, featured: true, daysAgo: $age);
        }
        $this->business('other', daysAgo: 0);

        $this->getJson('/api/featured-businesses')->assertOk()
            ->assertJsonPath('data.*.slug', [
                'featured-1', 'featured-2', 'featured-3', 'featured-4', 'featured-5', 'featured-6',
            ]);
    }

    public function test_cards_get_the_short_description_like_the_directory(): void
    {
        $business = $this->business('long', featured: true);
        $business->update(['description' => str_repeat('Përshkrim i gjatë. ', 30)]);

        $card = $this->getJson('/api/featured-businesses')->assertOk()->json('data.0');
        $this->assertLessThanOrEqual(223, mb_strlen($card['description']));
        $this->assertArrayNotHasKey('images', $card);
    }

    public function test_empty_catalogue_returns_an_empty_list(): void
    {
        $this->getJson('/api/featured-businesses')->assertOk()->assertExactJson(['data' => []]);
    }

    public function test_admin_can_mark_and_unmark_a_business_as_featured(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));

        $id = $this->postJson('/api/admin/businesses', ['name' => 'Furra', 'is_featured' => true])
            ->assertCreated()->assertJsonPath('data.is_featured', true)->json('data.id');
        $this->putJson('/api/admin/businesses/'.$id, ['is_featured' => false])
            ->assertOk()->assertJsonPath('data.is_featured', false);
        $this->putJson('/api/admin/businesses/'.$id, ['is_featured' => 'po'])
            ->assertUnprocessable()->assertJsonValidationErrors('is_featured');
        $this->assertFalse(Business::findOrFail($id)->is_featured);
    }
}
