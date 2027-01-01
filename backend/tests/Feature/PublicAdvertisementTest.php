<?php

namespace Tests\Feature;

use App\Http\Controllers\AdvertisementController;
use App\Models\Advertisement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicAdvertisementTest extends TestCase
{
    use RefreshDatabase;

    public function test_one_highest_priority_ad_is_returned_per_placement_separately_from_businesses(): void
    {
        $this->seed();
        $this->getJson('/api/advertisements')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.business.slug', 'shporta-e-lagjes')
            ->assertJsonPath('data.1.business.slug', 'punetoria-rrota');
        $this->getJson('/api/advertisements?placement=home_banner')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.business.slug', 'shporta-e-lagjes')
            ->assertHeader('Cache-Control', 'no-store, private');
        $winner = $this->getJson('/api/advertisements?placement=home_banner')->json('data.0');
        $this->assertSame(Advertisement::findOrFail($winner['id'])->ends_at->toIso8601String(), $winner['expires_at']);
        $this->assertNotEmpty($winner['server_time']);
        $this->getJson('/api/businesses')->assertOk()->assertJsonPath('meta.total', 26);
    }

    public function test_equal_priorities_use_oldest_creation_then_id(): void
    {
        $this->seed();
        $ads = Advertisement::active()->where('placement', 'home_banner')->orderBy('id')->get();
        $first = $ads[0];
        $second = $ads[1];
        $first->forceFill(['priority' => 20, 'created_at' => now()->subDay()])->save();
        $second->forceFill(['priority' => 20, 'created_at' => now()->subDays(2)])->save();
        $this->getJson('/api/advertisements?placement=home_banner')->assertOk()
            ->assertJsonPath('data.0.id', $second->id);
        $second->forceFill(['created_at' => $first->created_at])->save();
        $this->getJson('/api/advertisements?placement=home_banner')->assertOk()
            ->assertJsonPath('data.0.id', $first->id);
    }

    public function test_scheduled_expired_disabled_and_unpublished_ads_are_excluded_at_time_boundaries(): void
    {
        $this->travelTo(now()->startOfSecond());
        $this->seed();
        $ad = Advertisement::active()->firstOrFail();
        Advertisement::where('id', '!=', $ad->id)->update(['is_active' => false]);
        $ad->update(['starts_at' => now()->addHour(), 'ends_at' => now()->addHours(2)]);
        $this->getJson('/api/advertisements')->assertOk()->assertExactJson(['data' => []]);
        $this->travelTo($ad->starts_at);
        $this->getJson('/api/advertisements')->assertOk()->assertJsonPath('data.0.id', $ad->id);
        foreach (['draft', 'archived'] as $status) {
            $ad->business->update(['status' => $status]);
            $this->getJson('/api/advertisements')->assertOk()->assertExactJson(['data' => []]);
        }
        $ad->business->update(['status' => 'published']);
        $ad->update(['is_active' => false]);
        $this->getJson('/api/advertisements')->assertOk()->assertExactJson(['data' => []]);
        $ad->update(['is_active' => true]);
        $this->travelTo($ad->ends_at->copy()->subSecond());
        $this->getJson('/api/advertisements')->assertOk()->assertJsonCount(1, 'data');
        $this->travelTo($ad->ends_at);
        $this->getJson('/api/advertisements')->assertOk()->assertExactJson(['data' => []]);
        $this->travelTo($ad->ends_at->copy()->addSecond());
        $this->getJson('/api/advertisements')->assertOk()->assertExactJson(['data' => []]);
    }

    public function test_the_ad_carries_the_business_category_and_a_short_summary(): void
    {
        $this->seed();
        $ad = Advertisement::active()->where('placement', 'home_banner')->orderByDesc('priority')->firstOrFail();
        $business = $ad->business;
        $business->update(['description' => str_repeat('Përshkrim i gjatë i biznesit. ', 20)]);

        $item = $this->getJson('/api/advertisements?placement=home_banner')->assertOk()->json('data.0.business');
        $this->assertSame($business->category->name, $item['category']);
        $this->assertLessThanOrEqual(161, mb_strlen($item['summary']));
        $this->assertStringStartsWith('Përshkrim i gjatë', $item['summary']);
        $this->assertSame(['id', 'name', 'slug', 'is_demo', 'category', 'summary'], array_keys($item));
    }

    public function test_the_ad_summary_ends_at_a_whole_word(): void
    {
        $description = 'Hapësirë e menduar për shërbime të zakonshme të kujdesit oral dhe informacion mbi higjienën dentare. '
            .'Vizitat organizohen me rezervim dhe hollësitë e shërbimit sqarohen gjatë takimit të parë.';
        $summary = AdvertisementController::summary($description);

        // The 160th character falls inside "sqarohen": the summary stops before it, never mid-word.
        $this->assertSame('Hapësirë e menduar për shërbime të zakonshme të kujdesit oral dhe informacion mbi higjienën dentare. '
            .'Vizitat organizohen me rezervim dhe hollësitë e shërbimit…', $summary);
        // No punctuation before the ellipsis, short texts stay whole, and one long word is still cut.
        $this->assertSame(
            'Një fjali e shkurtër…',
            AdvertisementController::summary('Një fjali e shkurtër. Dhe një tjetër.', 21)
        );
        $this->assertSame('Një fjali e shkurtër.', AdvertisementController::summary('Një fjali e shkurtër.'));
        $this->assertSame(str_repeat('a', 10).'…', AdvertisementController::summary(str_repeat('a', 30), 10));
        // In the API too.
        $this->seed();
        $ad = Advertisement::active()->where('placement', 'home_banner')->orderByDesc('priority')->firstOrFail();
        $ad->business->update(['description' => $description]);
        $this->getJson('/api/advertisements?placement=home_banner')
            ->assertJsonPath('data.0.business.summary', $summary);
    }

    public function test_unknown_or_array_placement_is_rejected(): void
    {
        foreach (['placement=unknown', 'placement[]=home_banner'] as $query) {
            $this->get('/api/advertisements?'.$query)->assertUnprocessable()->assertJsonValidationErrors('placement');
        }
    }

    public function test_empty_destination_uses_the_business_profile_link(): void
    {
        $this->seed();
        $ad = Advertisement::active()->where('placement', 'home_banner')->orderByDesc('priority')->firstOrFail();
        $ad->update(['destination' => null]);

        $this->getJson('/api/advertisements?placement=home_banner')
            ->assertOk()->assertJsonPath('data.0.destination', '/bizneset/'.$ad->business->slug);
    }
}
