<?php

namespace Tests\Feature;

use Tests\TestCase;

class CorsTest extends TestCase
{
    public function test_api_does_not_allow_arbitrary_origins(): void
    {
        $this->withHeader('Origin', 'https://sulmues.example')
            ->getJson('/api/health')
            ->assertHeaderMissing('Access-Control-Allow-Origin');
    }

    public function test_listed_origin_is_allowed(): void
    {
        config(['cors.allowed_origins' => ['https://praktika-p1-thaqi.vercel.app']]);

        $this->withHeader('Origin', 'https://praktika-p1-thaqi.vercel.app')
            ->getJson('/api/health')
            ->assertHeader('Access-Control-Allow-Origin', 'https://praktika-p1-thaqi.vercel.app');
    }
}
