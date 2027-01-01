<?php

namespace Database\Seeders;

use App\Models\Business;
use App\Models\Category;
use App\Models\Service;
use App\Models\Settlement;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class DemoBusinessSeeder extends Seeder
{
    /** Slugs of the first seeded versions; such rows are renamed, and their old links redirect. */
    public const LEGACY_SLUG = 'demo-biznes-%02d';

    /** Category slug => the services that fit it. */
    public const BUSINESS_TYPES = [
        'gastronomi' => ['dergesa', 'merr-me-vete'],
        'tregti' => ['dergesa', 'marrje-ne-dyqan'],
        'automjete' => ['riparime', 'rezervime'],
        'shendetesi' => ['konsultime', 'rezervime'],
        'teknologji' => ['instalim', 'riparime'],
        'sherbime-profesionale' => ['konsultime', 'porosi-te-vecanta'],
    ];

    /** Profiles whose type does not follow the rotation, so that it matches their name and description. */
    public const CATEGORY_OVERRIDES = [27 => 'gastronomi', 29 => 'automjete', 30 => 'shendetesi'];

    /** Published profiles kept without a photo, so the catalogue shows both cases. */
    public const WITHOUT_PHOTO = [12, 23];

    public static function profiles(): Collection
    {
        return collect(json_decode(
            file_get_contents(__DIR__.'/presentation-businesses.json'),
            true,
            flags: JSON_THROW_ON_ERROR
        ))->keyBy('number');
    }

    public static function slugFor(int $number): string
    {
        return Str::slug(self::profiles()[$number]['name']);
    }

    public static function categoryFor(int $number): string
    {
        return self::CATEGORY_OVERRIDES[$number]
            ?? array_keys(self::BUSINESS_TYPES)[($number - 1) % count(self::BUSINESS_TYPES)];
    }

    /** @return list<string> */
    public static function servicesFor(int $number): array
    {
        $services = self::BUSINESS_TYPES[self::categoryFor($number)];
        if ($number % 2 === 0) {
            $services[] = 'parking';
        }
        if ($number % 3 === 0) {
            $services[] = 'pagese-me-kartele';
        }

        return $services;
    }

    public function run(): void
    {
        $categories = Category::whereIn('slug', array_keys(self::BUSINESS_TYPES))->get()->keyBy('slug');
        $settlements = Settlement::whereIn('slug', ['lipjan', 'janjeve', 'magure', 'sllovi'])
            ->orderBy('id')->get();
        $services = Service::pluck('id', 'slug');
        $profiles = self::profiles();
        $photos = collect(json_decode(
            file_get_contents(__DIR__.'/presentation-photos.json'),
            true,
            flags: JSON_THROW_ON_ERROR
        ))->keyBy('number');

        for ($number = 1; $number <= 30; $number++) {
            $settlement = $settlements[($number - 1) % $settlements->count()];
            $slug = self::slugFor($number);
            $profile = $profiles[$number];
            $status = 'published';

            if ($number === 27 || $number === 28) {
                $status = 'draft';
            } elseif ($number >= 29) {
                $status = 'archived';
            }

            // A catalogue seeded before readable slugs still has demo-biznes-NN: rename that row
            // through the model, which keeps the old link as a redirect.
            $business = Business::where('is_demo', true)->where('slug', $slug)->first()
                ?? Business::where('is_demo', true)->where('slug', sprintf(self::LEGACY_SLUG, $number))->first()
                ?? new Business;

            $business->fill([
                'slug' => $slug,
                'is_demo' => true,
                'name' => $profile['name'],
                'description' => $profile['description'],
                'category_id' => $categories[self::categoryFor($number)]->id,
                'settlement_id' => $settlement->id,
                'address' => null,
                'phone' => null,
                'email' => null,
                'website' => null,
                'social_links' => null,
                'latitude' => null,
                'longitude' => null,
                'location_verified' => false,
                'status' => $status,
                'is_featured' => $number <= 6,
            ])->save();

            // Keep one incomplete draft to exercise the future admin form.
            if ($number === 28) {
                $business->update([
                    'description' => null, 'category_id' => null, 'settlement_id' => null,
                    'address' => null, 'phone' => null, 'latitude' => null, 'longitude' => null,
                ]);
            }

            $business->services()->sync($services->only(self::servicesFor($number))->values()->all());

            if ($number % 3 !== 0) {
                for ($day = 0; $day <= 6; $day++) {
                    $business->hours()->updateOrCreate(['day_of_week' => $day], [
                        'opens_at' => $day === 0 ? null : '08:00:00',
                        'closes_at' => $day === 0 ? null : '17:00:00',
                        'is_closed' => $day === 0,
                    ]);
                }
            }

            // These paths are reserved for the seeder; uploaded paths live under /storage.
            $business->images()->where('path', '/demo/business-gallery.svg')->delete();
            $photoPath = sprintf('/demo/photos/%02d.jpg', $number);
            if ($number <= 26 && ! in_array($number, self::WITHOUT_PHOTO, true)) {
                $ownedImage = $business->images()->whereIn('path', [$photoPath, '/demo/business-logo.svg'])->first();
                if ($ownedImage) {
                    $ownedImage->update([
                        'path' => $photoPath,
                        'alt_text' => $photos[$number]['alt'].'; fotografi ilustruese.',
                        'kind' => 'gallery',
                    ]);
                } elseif (! $business->images()->exists()) {
                    $business->images()->create([
                        'sort_order' => 0,
                        'path' => $photoPath,
                        'alt_text' => $photos[$number]['alt'].'; fotografi ilustruese.',
                        'kind' => 'gallery',
                    ]);
                }
            } else {
                $business->images()->where('path', $photoPath)->delete();
            }
            $business->images()->where('path', '/demo/business-logo.svg')->delete();
        }
    }
}
