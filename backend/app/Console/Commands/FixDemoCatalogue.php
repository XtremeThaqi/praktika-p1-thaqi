<?php

namespace App\Console\Commands;

use App\Models\Advertisement;
use App\Models\Business;
use App\Models\Category;
use App\Models\Service;
use Database\Seeders\DemoAdvertisementSeeder;
use Database\Seeders\DemoBusinessSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

/**
 * One-off: brings a catalogue seeded before December 2026 in line with the current demo seeders.
 *
 * Every change first checks that the value is still the one the old seeder wrote; a value an
 * administrator has edited since is left alone and reported. Everything runs in one transaction,
 * and --dry-run rolls it back after printing the changes.
 */
class FixDemoCatalogue extends Command
{
    protected $signature = 'demo:fix-catalogue {--dry-run : Print the changes, then roll them back}';

    protected $description = 'One-off: readable demo slugs (old links redirect), corrected demo categories and services, the renamed pick-up service, the demo data mix and planned/expired ad examples';

    /** What the first demo seeder wrote, for the values this command replaces. */
    public const OLD = [
        'service_name' => 'Marrje në dyqan',
        'names' => [27 => 'Kafja e Oborrit'],
        'categories' => [27 => 'automjete', 29 => 'teknologji', 30 => 'sherbime-profesionale'],
        'services' => [
            27 => ['riparime', 'rezervime', 'pagese-me-kartele'],
            29 => ['instalim', 'riparime'],
            30 => ['konsultime', 'porosi-te-vecanta', 'parking', 'pagese-me-kartele'],
        ],
        'descriptions' => [
            7 => 'Furrë buke me produkte të pjekura gjatë ditës, simite dhe ëmbëlsira të thjeshta. Oferta ndryshon sipas orarit të pjekjes dhe stinës.',
            16 => 'Dyqan syzesh dhe aksesorësh për mirëmbajtjen e tyre. Vizitorët mund të krahasojnë korniza dhe të marrin informacion për porositë e mundshme.',
            18 => 'Studio për dizajn grafik, materiale prezantimi dhe përgatitje për shtyp. Çdo porosi nis me një bisedë për përmbajtjen, afatin dhe formatin e dëshiruar.',
        ],
    ];

    /** @var list<array{string, string, string, string, string}> */
    private array $rows = [];

    private int $changes = 0;

    public function handle(): int
    {
        // The console keeps one instance per process: start every run from zero.
        $this->rows = [];
        $this->changes = 0;

        if (! Schema::hasTable('business_slug_redirects')) {
            $this->error('Run the migrations first: the business_slug_redirects table is missing.');

            return self::FAILURE;
        }

        $adsBefore = $this->advertisementStates();

        DB::beginTransaction();
        try {
            $this->renameService();
            $this->fixMisfiledProfiles();
            $this->applyDataMix();
            $this->useReadableSlugs();
            $this->addAdvertisementExamples();
            $this->reportFeatured();
            $adsAfter = $this->advertisementStates();
            foreach (array_keys($adsBefore + $adsAfter) as $state) {
                $this->record('Advertisements', $state, (string) ($adsBefore[$state] ?? 0), (string) ($adsAfter[$state] ?? 0), 'count');
            }
        } catch (Throwable $exception) {
            DB::rollBack();
            throw $exception;
        }

        $this->table(['Record', 'Field', 'Before', 'After', 'Result'], $this->rows);

        if ($this->option('dry-run')) {
            DB::rollBack();
            $this->info("Dry run: {$this->changes} change(s) found, nothing was saved.");
        } else {
            DB::commit();
            $this->info("Saved {$this->changes} change(s).");
        }

        return self::SUCCESS;
    }

    private function renameService(): void
    {
        $service = Service::where('slug', 'marrje-ne-dyqan')->first();
        if (! $service) {
            return;
        }
        $this->change("Service {$service->slug}", 'name', $service->name, self::OLD['service_name'],
            'Porosit dhe merr në dyqan', fn ($value) => $service->update(['name' => $value]));
    }

    private function fixMisfiledProfiles(): void
    {
        $categories = Category::pluck('id', 'slug');
        $services = Service::pluck('id', 'slug');

        foreach (DemoBusinessSeeder::CATEGORY_OVERRIDES as $number => $categorySlug) {
            $business = $this->demoBusiness($number);
            if (! $business) {
                continue;
            }

            if (isset(self::OLD['names'][$number])) {
                $this->change($this->label($business), 'name', $business->name, self::OLD['names'][$number],
                    DemoBusinessSeeder::profiles()[$number]['name'], fn ($value) => $business->update(['name' => $value]));
            }

            $current = $business->category_id ? (string) $categories->search($business->category_id) : '—';
            $this->change($this->label($business), 'category', $current, self::OLD['categories'][$number],
                $categorySlug, fn ($value) => $business->update(['category_id' => $categories[$value]]));

            $currentServices = $business->services()->pluck('slug')->sort()->values()->all();
            $oldServices = collect(self::OLD['services'][$number])->sort()->values()->all();
            $newServices = collect(DemoBusinessSeeder::servicesFor($number))->sort()->values()->all();
            $this->change($this->label($business), 'services', implode(', ', $currentServices), implode(', ', $oldServices),
                implode(', ', $newServices), fn () => $business->services()->sync($services->only($newServices)->values()->all()));
        }
    }

    private function applyDataMix(): void
    {
        foreach (self::OLD['descriptions'] as $number => $old) {
            $business = $this->demoBusiness($number);
            if ($business) {
                $this->change($this->label($business), 'description', (string) $business->description, $old,
                    DemoBusinessSeeder::profiles()[$number]['description'],
                    fn ($value) => $business->update(['description' => $value]));
            }
        }

        foreach (DemoBusinessSeeder::WITHOUT_PHOTO as $number) {
            $business = $this->demoBusiness($number);
            if (! $business) {
                continue;
            }
            // Only the seeder's own photo; an uploaded image stays.
            $path = sprintf('/demo/photos/%02d.jpg', $number);
            $image = $business->images()->where('path', $path)->first();
            $this->record($this->label($business), 'photo', $image ? $path : '—', '—', $image ? 'changed' : 'already done');
            if ($image) {
                $image->delete();
                $this->changes++;
            }
        }
    }

    private function useReadableSlugs(): void
    {
        $legacy = Business::where('is_demo', true)->where('slug', 'like', 'demo-biznes-%')->orderBy('id')->get()
            ->filter(fn (Business $business) => preg_match('/^demo-biznes-\d{2}$/', $business->slug));

        foreach ($legacy as $business) {
            $base = Str::slug($business->name) ?: 'biznes';
            $slug = $base;
            for ($suffix = 2; ! Business::slugIsFree($slug, $business->id); $suffix++) {
                $slug = "$base-$suffix";
            }
            $old = $business->slug;
            $business->slug = $slug;
            $business->save(); // records the redirect from the old slug
            $this->changes++;
            $this->record("Business #{$business->id}", 'slug', $old, $slug, 'changed; the old link redirects');
        }
    }

    /** One planned and one expired example ad, dated from now, for published demo businesses. */
    private function addAdvertisementExamples(): void
    {
        $now = now();
        $examples = collect(DemoAdvertisementSeeder::ADVERTISEMENTS)
            ->whereIn('business', DemoAdvertisementSeeder::STATE_EXAMPLES);

        foreach ($examples as $data) {
            $business = $this->demoBusiness($data['business']);
            if (! $business || $business->status !== 'published') {
                $this->record('Advertisement', 'example', '—', '—', 'skipped: demo business #'.$data['business'].' is not published');

                continue;
            }
            $existing = Advertisement::where('business_id', $business->id)->where('placement', $data['placement'])
                ->where('image_path', DemoAdvertisementSeeder::imagePath($data['business']))->first();
            if ($existing) {
                $this->record("Advertisement #{$existing->id}", $business->name, $this->describeAd($existing), $this->describeAd($existing), 'already done');

                continue;
            }
            $advertisement = Advertisement::create(DemoAdvertisementSeeder::attributes($data, $business, $now));
            $this->changes++;
            $this->record("Advertisement #{$advertisement->id}", $business->name, '—', $this->describeAd($advertisement), 'changed');
        }
    }

    private function describeAd(Advertisement $advertisement): string
    {
        $state = $advertisement->starts_at > now() ? 'planned' : ($advertisement->ends_at <= now() ? 'expired' : 'active');

        return sprintf('%s, %s, %s → %s', $state, $advertisement->placement,
            $advertisement->starts_at->format('Y-m-d'), $advertisement->ends_at->format('Y-m-d'));
    }

    /** @return array<string, int> Ads by the state the admin list shows. */
    private function advertisementStates(): array
    {
        $now = now();
        $states = ['active' => 0, 'planned' => 0, 'expired' => 0, 'disabled' => 0, 'business not published' => 0];
        foreach (Advertisement::with('business:id,status')->get() as $advertisement) {
            $state = match (true) {
                ! $advertisement->is_active => 'disabled',
                $advertisement->business?->status !== 'published' => 'business not published',
                $advertisement->starts_at > $now => 'planned',
                $advertisement->ends_at <= $now => 'expired',
                default => 'active',
            };
            $states[$state]++;
        }

        return $states;
    }

    private function reportFeatured(): void
    {
        $featured = Business::published()->where('is_featured', true)->count();
        $this->record('Home page', 'published "I veçuar"', (string) $featured, (string) $featured,
            $featured >= 6 ? 'no change needed' : 'fewer than 6: filled with the newest');
    }

    private function demoBusiness(int $number): ?Business
    {
        return Business::where('is_demo', true)
            ->whereIn('slug', [sprintf(DemoBusinessSeeder::LEGACY_SLUG, $number), DemoBusinessSeeder::slugFor($number)])
            ->first();
    }

    private function label(Business $business): string
    {
        return "Business #{$business->id}";
    }

    /** Applies $apply($new) only while the field still holds the old seeded value. */
    private function change(string $record, string $field, string $current, string $old, string $new, callable $apply): void
    {
        if ($current === $new) {
            $this->record($record, $field, $current, $new, 'already done');
        } elseif ($current === $old) {
            $apply($new);
            $this->changes++;
            $this->record($record, $field, $current, $new, 'changed');
        } else {
            $this->record($record, $field, $current, $current, 'skipped: edited by an administrator');
        }
    }

    private function record(string $record, string $field, string $before, string $after, string $result): void
    {
        $this->rows[] = [$record, $field, Str::limit($before, 60), Str::limit($after, 60), $result];
    }
}
