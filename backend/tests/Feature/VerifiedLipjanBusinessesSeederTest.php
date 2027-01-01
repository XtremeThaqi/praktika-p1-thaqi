<?php

namespace Tests\Feature;

use App\Models\Business;
use Database\Seeders\VerifiedLipjanBusinessesSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class VerifiedLipjanBusinessesSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_optional_sourced_listings_expose_real_map_data_without_changing_base_seed(): void
    {
        $this->seed();

        $this->assertDatabaseCount('businesses', 30);
        $this->assertSame(26, Business::published()->count());

        $this->seed(VerifiedLipjanBusinessesSeeder::class);

        $this->assertDatabaseCount('businesses', 33);
        $this->assertDatabaseCount('settlements', 5);
        $this->assertSame(29, Business::published()->count());
        $this->assertSame(30, Business::where('is_demo', true)->count());

        foreach (['restaurant-mangall-janjeve', 'neptun-lipjan', 'ramjani-babush'] as $slug) {
            $business = Business::where('slug', $slug)->firstOrFail();
            $this->assertSame('published', $business->status);
            $this->assertFalse($business->is_demo);
            $this->assertTrue($business->location_verified);
            $this->assertNotNull($business->latitude);
            $this->assertNotNull($business->longitude);
            $this->assertNotEmpty($business->phone);
            $this->assertNotEmpty($business->address);
            // The public description describes the business; sources live in the seeder comments.
            foreach (['publikuar', 'OpenStreetMap', 'burim', 'faqen zyrtare'] as $sourceNote) {
                $this->assertStringNotContainsStringIgnoringCase($sourceNote, $business->description);
            }
            $this->getJson('/api/businesses/'.$slug)->assertOk()
                ->assertJsonPath('data.id', $business->id);
        }
        // Albanian genitive: "e Neptunit", not "e Neptun".
        $this->assertStringStartsWith(
            'Dega e Neptunit në Lipjan:',
            Business::where('slug', 'neptun-lipjan')->value('description')
        );

        $this->getJson('/api/businesses?has_website=1')->assertOk()
            ->assertJsonPath('meta.total', 3);
        // Hours only where the business publishes one consistent schedule.
        $this->assertSame(0, Business::where('slug', 'restaurant-mangall-janjeve')->firstOrFail()->hours()->count());
        $this->assertSame(7, Business::where('slug', 'neptun-lipjan')->firstOrFail()->hours()->count());
        $this->assertSame(0, Business::where('slug', 'ramjani-babush')->firstOrFail()->hours()->count());
        $this->getJson('/api/businesses?q=Neptun')->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.slug', 'neptun-lipjan');
    }

    public function test_optional_sourced_listings_do_not_overwrite_administrator_edits_on_rerun(): void
    {
        $this->seed();
        $this->seed(VerifiedLipjanBusinessesSeeder::class);

        $business = Business::where('slug', 'neptun-lipjan')->firstOrFail();
        $id = $business->id;
        $business->update(['description' => 'Administrator-reviewed description']);
        $business->hours()->where('day_of_week', 0)
            ->update(['is_closed' => true, 'opens_at' => null, 'closes_at' => null]);
        $hours = DB::table('business_hours')->count();

        $this->seed(VerifiedLipjanBusinessesSeeder::class);

        $this->assertDatabaseCount('businesses', 33);
        $this->assertDatabaseCount('business_hours', $hours);
        $this->assertTrue((bool) $business->hours()->where('day_of_week', 0)->value('is_closed'));
        $this->assertSame($id, $business->fresh()->id);
        $this->assertSame('Administrator-reviewed description', $business->fresh()->description);
    }
}
