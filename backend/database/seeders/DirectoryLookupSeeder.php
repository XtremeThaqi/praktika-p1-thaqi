<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Service;
use App\Models\Settlement;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DirectoryLookupSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            'Gastronomi', 'Tregti', 'Automjete', 'Shëndetësi', 'Teknologji', 'Shërbime profesionale',
        ] as $name) {
            Category::firstOrCreate(['slug' => Str::slug($name)], ['name' => $name]);
        }

        foreach (['Lipjan', 'Janjevë', 'Magurë', 'Sllovi'] as $name) {
            Settlement::firstOrCreate(['slug' => Str::slug($name)], ['name' => $name]);
        }

        // "Merr me vete" is for food; the shop service keeps its first slug under a clearer name.
        $services = [
            'dergesa' => 'Dërgesa',
            'merr-me-vete' => 'Merr me vete',
            'marrje-ne-dyqan' => 'Porosit dhe merr në dyqan',
            'rezervime' => 'Rezervime',
            'konsultime' => 'Konsultime',
            'instalim' => 'Instalim',
            'riparime' => 'Riparime',
            'porosi-te-vecanta' => 'Porosi të veçanta',
            'parking' => 'Parking',
            'pagese-me-kartele' => 'Pagesë me kartelë',
        ];
        foreach ($services as $slug => $name) {
            Service::firstOrCreate(['slug' => $slug], ['name' => $name]);
        }
    }
}
