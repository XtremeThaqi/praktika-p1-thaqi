<?php

namespace Database\Seeders;

use App\Models\Business;
use App\Models\Category;
use App\Models\Settlement;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class VerifiedLipjanBusinessesSeeder extends Seeder
{
    /**
     * Optional, source-documented public listings for a demonstrable map.
     *
     * Run explicitly: php artisan db:seed --class=VerifiedLipjanBusinessesSeeder
     * This seeder never rewrites existing business rows or administrator edits.
     *
     * Only contact details each business publishes itself (no personal numbers).
     * Last checked against the sources below on 2026-12-16; check again before
     * running this on a public database.
     */
    public function run(): void
    {
        // Daily opening hours as published by the business; null when the sources disagree.
        $records = [
            [
                // Sources: https://mangall-restaurant.com/ and /contact-us/ (address, phone, email,
                // "panoramik mbi kodrinat e Janjevës", private events); https://www.facebook.com/mangallks
                // (active in 2026; same phone, email and address); location compared with the building of
                // OpenStreetMap way 1077497580. No hours: the website (12:00–23:00 daily), Facebook
                // (12:00–22:30) and a recent TikTok post (closed on Monday, Tue–Fri 13:00–22:30) disagree.
                'slug' => 'restaurant-mangall-janjeve',
                'name' => 'Restaurant Mangall',
                'category' => 'gastronomi',
                'settlement' => 'janjeve',
                'settlement_name' => 'Janjevë',
                'description' => 'Restorant panoramik mbi kodrinat e Janjevës, me kuzhinë tradicionale dhe bashkëkohore. '
                    .'Organizon edhe evente private.',
                'address' => 'Nallban Qeshme, Janjevë, Lipjan',
                'phone' => '+383 48 777 285',
                'email' => 'mangallrestaurant@gmail.com',
                'website' => 'https://mangall-restaurant.com/',
                'latitude' => 42.56316,
                'longitude' => 21.21836,
                'hours' => null,
            ],
            [
                // Sources: https://www.neptun-ks.com/dyqane.nspx, "NEPTUN LIPJAN" (address "Rr. Avdi Kelmendi
                // (Ngjitur me Interex)", branch phone, hours 9:00–21:00 every day; the list is loaded by
                // JavaScript); shop location from OpenStreetMap node 5984891118.
                'slug' => 'neptun-lipjan',
                'name' => 'Neptun Lipjan',
                'category' => 'teknologji',
                'settlement' => 'lipjan',
                'settlement_name' => 'Lipjan',
                'description' => 'Dega e Neptunit në Lipjan: dyqan i pajisjeve elektronike '
                    .'në rrugën Avdi Kelmendi, ngjitur me Interex.',
                'address' => 'Rr. Avdi Kelmendi, Lipjan',
                'phone' => '+383 45 999 520',
                'email' => null,
                'website' => 'https://www.neptun-ks.com/',
                'latitude' => 42.52698,
                'longitude' => 21.11888,
                'hours' => ['09:00:00', '21:00:00'],
            ],
            [
                // Sources: https://ramjani.com/ and /contact-us/ (address, phone listed for products, email,
                // map pin, products, "since 1993"). No hours: the two pages disagree about Saturday.
                'slug' => 'ramjani-babush',
                'name' => 'Ramjani SH.P.K.',
                'category' => 'tregti',
                'settlement' => 'babush-i-muhaxhereve',
                'settlement_name' => 'Babush i Muhaxherëve',
                'description' => 'Kompani në Babush i Muhaxherëve që shet pirunë ngritës, makineri dhe pajisje elektrike, '
                    .'mjete transporti dhe pjesë industriale. Vepron që nga viti 1993.',
                'address' => 'Babush i Muhaxherëve, Lipjan',
                'phone' => '+383 44 111 006',
                'email' => 'info@ramjani.com',
                'website' => 'https://ramjani.com/',
                'latitude' => 42.463137568,
                'longitude' => 21.172392443,
                'hours' => null,
            ],
        ];

        DB::transaction(function () use ($records): void {
            foreach ($records as $record) {
                $category = Category::where('slug', $record['category'])->firstOrFail();
                $settlement = Settlement::firstOrCreate(
                    ['slug' => $record['settlement']],
                    ['name' => $record['settlement_name']]
                );

                // firstOrCreate preserves administrator edits on every subsequent run.
                $business = Business::firstOrCreate(['slug' => $record['slug']], [
                    'name' => $record['name'],
                    'description' => $record['description'],
                    'category_id' => $category->id,
                    'settlement_id' => $settlement->id,
                    'address' => $record['address'],
                    'phone' => $record['phone'],
                    'email' => $record['email'],
                    'website' => $record['website'],
                    'latitude' => $record['latitude'],
                    'longitude' => $record['longitude'],
                    'location_verified' => true,
                    'status' => 'published',
                    'is_demo' => false,
                    'is_featured' => false,
                ]);

                if ($business->wasRecentlyCreated && $record['hours']) {
                    [$opens, $closes] = $record['hours'];
                    for ($day = 0; $day <= 6; $day++) {
                        $business->hours()->create([
                            'day_of_week' => $day, 'opens_at' => $opens, 'closes_at' => $closes, 'is_closed' => false,
                        ]);
                    }
                }
            }
        });
    }
}
