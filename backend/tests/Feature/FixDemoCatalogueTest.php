<?php

namespace Tests\Feature;

use App\Console\Commands\FixDemoCatalogue;
use App\Models\Advertisement;
use App\Models\Business;
use App\Models\BusinessSlugRedirect;
use App\Models\Category;
use App\Models\Service;
use Database\Seeders\DemoBusinessSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class FixDemoCatalogueTest extends TestCase
{
    use RefreshDatabase;

    public function test_dry_run_prints_the_changes_and_saves_nothing(): void
    {
        $this->olderCatalogue();
        $before = $this->snapshot();

        $this->artisan('demo:fix-catalogue', ['--dry-run' => true])
            ->expectsOutputToContain('Dry run: 45 change(s) found, nothing was saved.')
            ->assertSuccessful();

        $this->assertSame($before, $this->snapshot());
    }

    public function test_it_fixes_an_older_catalogue_and_keeps_old_links_working(): void
    {
        $this->olderCatalogue();
        $ids = Business::orderBy('id')->pluck('id')->all();

        $this->artisan('demo:fix-catalogue')->expectsOutputToContain('Saved 45 change(s).')->assertSuccessful();

        $this->assertSame($ids, Business::orderBy('id')->pluck('id')->all());
        $this->assertSame(0, Business::where('slug', 'like', 'demo-biznes-%')->count());
        $this->assertDatabaseCount('business_slug_redirects', 30);
        $this->getJson('/api/businesses/demo-biznes-01')->assertStatus(301)
            ->assertHeader('Location', '/api/businesses/kafja-te-bliri');

        $filxhani = Business::where('slug', 'filxhani')->firstOrFail();
        $this->assertSame('Filxhani', $filxhani->name);
        $this->assertSame('gastronomi', $filxhani->category->slug);
        $this->assertEqualsCanonicalizing(['dergesa', 'merr-me-vete', 'pagese-me-kartele'], $filxhani->services()->pluck('slug')->all());
        $this->assertSame('automjete', Business::where('slug', 'pike-servisi')->firstOrFail()->category->slug);
        $this->assertSame('shendetesi', Business::where('slug', 'kendi-i-kujdesit')->firstOrFail()->category->slug);
        $this->assertSame('Porosit dhe merr në dyqan', Service::where('slug', 'marrje-ne-dyqan')->value('name'));
        $this->assertSame(DemoBusinessSeeder::profiles()[7]['description'], Business::where('slug', 'furra-pranvera')->value('description'));
        $this->assertSame(0, Business::where('slug', 'zyra-e-numrave')->firstOrFail()->images()->count());

        // One planned and one expired example ad, dated from the run.
        $planned = Advertisement::where('business_id', Business::where('slug', 'furra-pranvera')->value('id'))->firstOrFail();
        $this->assertTrue($planned->starts_at->greaterThanOrEqualTo(now()->addDays(179)));
        $this->assertTrue($planned->ends_at->equalTo($planned->starts_at->copy()->addDays(30)));
        $this->assertTrue($planned->is_active);
        $expired = Advertisement::where('business_id', Business::where('slug', 'veshje-mimoza')->value('id'))->firstOrFail();
        $this->assertTrue($expired->ends_at->lessThanOrEqualTo(now()->subDays(29)));
        $this->getJson('/api/admin/advertisements')->assertUnauthorized();
        $this->assertSame(8, Advertisement::count());

        // The result is what a fresh seed gives, and a second run finds nothing to do.
        $this->assertSame($this->freshSeedSnapshot(), $this->snapshot(withRedirects: false));
        $this->artisan('demo:fix-catalogue')->expectsOutputToContain('Saved 0 change(s).')->assertSuccessful();
    }

    public function test_values_edited_by_an_administrator_are_left_alone(): void
    {
        $this->olderCatalogue();
        $archived = Business::where('slug', 'demo-biznes-29')->firstOrFail();
        $archived->update(['category_id' => Category::where('slug', 'tregti')->value('id')]);
        $draft = Business::where('slug', 'demo-biznes-27')->firstOrFail();
        $draft->update(['name' => 'Kafe e re']);
        $uploaded = Business::where('slug', 'demo-biznes-12')->firstOrFail()->images()->create([
            'sort_order' => 1, 'path' => '/storage/businesses/office.jpg', 'alt_text' => 'Zyra', 'kind' => 'gallery',
        ]);

        $this->artisan('demo:fix-catalogue')
            ->expectsOutputToContain('skipped: edited by an administrator')
            ->assertSuccessful();

        $this->assertSame('tregti', $archived->fresh()->category->slug);
        $this->assertSame('Kafe e re', $draft->fresh()->name);
        $this->assertSame('kafe-e-re', $draft->fresh()->slug);
        $this->assertSame('gastronomi', $draft->fresh()->category->slug);
        $this->assertNotNull($uploaded->fresh());
    }

    /** The catalogue as the first demo seeder left it (production before this change). */
    private function olderCatalogue(): void
    {
        $this->seed();
        $categories = Category::pluck('id', 'slug');
        $services = Service::pluck('id', 'slug');
        for ($number = 1; $number <= 30; $number++) {
            DB::table('businesses')->where('slug', DemoBusinessSeeder::slugFor($number))
                ->update(['slug' => sprintf('demo-biznes-%02d', $number)]);
        }
        $old = [
            27 => ['automjete', ['riparime', 'rezervime', 'pagese-me-kartele']],
            29 => ['teknologji', ['instalim', 'riparime']],
            30 => ['sherbime-profesionale', ['konsultime', 'porosi-te-vecanta', 'parking', 'pagese-me-kartele']],
        ];
        foreach ($old as $number => [$category, $slugs]) {
            $business = Business::where('slug', sprintf('demo-biznes-%02d', $number))->firstOrFail();
            DB::table('businesses')->where('id', $business->id)->update(['category_id' => $categories[$category]]);
            $business->services()->sync($services->only($slugs)->values()->all());
        }
        DB::table('businesses')->where('slug', 'demo-biznes-27')->update(['name' => 'Kafja e Oborrit']);
        foreach ([7, 16, 18] as $number) {
            DB::table('businesses')->where('slug', sprintf('demo-biznes-%02d', $number))->update([
                'description' => FixDemoCatalogue::OLD['descriptions'][$number],
            ]);
        }
        foreach ([12, 23] as $number) {
            Business::where('slug', sprintf('demo-biznes-%02d', $number))->firstOrFail()->images()->create([
                'sort_order' => 0, 'path' => sprintf('/demo/photos/%02d.jpg', $number),
                'alt_text' => 'Foto; fotografi ilustruese.', 'kind' => 'gallery',
            ]);
        }
        DB::table('services')->where('slug', 'marrje-ne-dyqan')->update(['name' => 'Marrje në dyqan']);
        DB::table('business_slug_redirects')->delete();
        $examples = collect([7, 8])->map(fn ($number) => Business::where('slug', sprintf('demo-biznes-%02d', $number))->value('id'));
        DB::table('advertisements')->whereIn('business_id', $examples)->delete();
    }

    private function snapshot(bool $withRedirects = true): array
    {
        $data = [
            'businesses' => DB::table('businesses')->orderBy('id')->get(['id', 'slug', 'name', 'category_id', 'description'])
                ->map(fn ($row) => (array) $row)->all(),
            'services' => DB::table('business_service')->orderBy('business_id')->orderBy('service_id')->get()
                ->map(fn ($row) => [$row->business_id, $row->service_id])->all(),
            'images' => DB::table('business_images')->orderBy('id')->pluck('path', 'business_id')->sortKeys()->all(),
            'service_names' => DB::table('services')->orderBy('id')->pluck('name')->all(),
            'advertisements' => DB::table('advertisements')->orderBy('id')->pluck('business_id')->all(),
        ];
        if ($withRedirects) {
            $data['redirects'] = BusinessSlugRedirect::count();
        }

        return $data;
    }

    private function freshSeedSnapshot(): array
    {
        $current = $this->snapshot(withRedirects: false);
        DB::beginTransaction();
        DB::table('business_images')->delete();
        DB::table('business_service')->delete();
        DB::table('business_hours')->delete();
        DB::table('advertisements')->delete();
        DB::table('business_slug_redirects')->delete();
        DB::table('businesses')->delete();
        $this->seed();
        $fresh = $this->snapshot(withRedirects: false);
        DB::rollBack();
        $this->assertSame($current, $this->snapshot(withRedirects: false));

        // Ids differ after a reseed; compare the content.
        $strip = fn (array $snapshot) => [
            collect($snapshot['businesses'])->map(fn ($row) => array_diff_key($row, ['id' => 1]))->all(),
            count($snapshot['services']), array_values($snapshot['images']), $snapshot['service_names'],
        ];

        return $strip($fresh) === $strip($current) ? $current : $fresh;
    }
}
