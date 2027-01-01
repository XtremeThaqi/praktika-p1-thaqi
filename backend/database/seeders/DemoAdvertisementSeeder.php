<?php

namespace Database\Seeders;

use App\Models\Advertisement;
use App\Models\Business;
use DateTimeInterface;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DemoAdvertisementSeeder extends Seeder
{
    /** Dates are days from the moment the seeder runs, so each example keeps its state at demo time. */
    public const ADVERTISEMENTS = [
        ['business' => 1, 'placement' => 'home_banner', 'start_days' => -2, 'end_days' => 14, 'priority' => 10, 'active' => true],
        ['business' => 2, 'placement' => 'home_banner', 'start_days' => -1, 'end_days' => 7, 'priority' => 20, 'active' => true],
        ['business' => 3, 'placement' => 'results_sidebar', 'start_days' => -2, 'end_days' => 7, 'priority' => 10, 'active' => true],
        ['business' => 4, 'placement' => 'home_banner', 'start_days' => 3, 'end_days' => 10, 'priority' => 30, 'active' => true],
        ['business' => 5, 'placement' => 'results_sidebar', 'start_days' => -10, 'end_days' => -1, 'priority' => 10, 'active' => true],
        ['business' => 6, 'placement' => 'home_banner', 'start_days' => -2, 'end_days' => 7, 'priority' => 40, 'active' => false],
        // A planned example that stays planned for 180 days after seeding and an expired one, even
        // in a catalogue where administrators have re-dated the ads above.
        ['business' => 7, 'placement' => 'home_banner', 'start_days' => 180, 'end_days' => 210, 'priority' => 15, 'active' => true],
        ['business' => 8, 'placement' => 'results_sidebar', 'start_days' => -60, 'end_days' => -30, 'priority' => 15, 'active' => true],
    ];

    /** The planned (7) and expired (8) examples, added to existing catalogues by demo:fix-catalogue. */
    public const STATE_EXAMPLES = [7, 8];

    /** @return array<string, mixed> */
    public static function attributes(array $data, Business $business, DateTimeInterface $now): array
    {
        $photos = collect(json_decode(
            file_get_contents(__DIR__.'/presentation-photos.json'),
            true,
            flags: JSON_THROW_ON_ERROR
        ))->keyBy('number');
        $now = Carbon::instance($now)->startOfSecond();

        return [
            'business_id' => $business->id,
            'placement' => $data['placement'],
            'image_path' => self::imagePath($data['business']),
            'alt_text' => $photos[$data['business']]['alt'].'; fotografi ilustruese për '.$business->name.'.',
            'destination' => null,
            'starts_at' => $now->copy()->addDays($data['start_days']),
            'ends_at' => $now->copy()->addDays($data['end_days']),
            'priority' => $data['priority'],
            'is_active' => $data['active'],
        ];
    }

    public static function imagePath(int $number): string
    {
        return sprintf('/demo/photos/%02d.jpg', $number);
    }

    public function run(): void
    {
        $now = now()->startOfSecond();

        foreach (self::ADVERTISEMENTS as $data) {
            $business = Business::where('slug', DemoBusinessSeeder::slugFor($data['business']))
                ->where('is_demo', true)->firstOrFail();

            $imagePath = self::imagePath($data['business']);
            $slot = Advertisement::where('business_id', $business->id)
                ->where('placement', $data['placement']);
            $advertisement = (clone $slot)->whereIn('image_path', [
                $imagePath, '/demo/advertisement.svg',
            ])->first();
            if (! $advertisement && $slot->exists()) {
                // A different image belongs to an administrator, not this seeder.
                continue;
            }
            $advertisement ??= new Advertisement;

            $advertisement->fill(self::attributes($data, $business, $now))->save();
        }
    }
}
