<?php

namespace App\Support;

class FreeSlug
{
    /**
     * Returns the slug, or the first free one of slug-2, slug-3 and so on.
     *
     * @param  callable(string): bool  $isFree
     */
    public static function find(string $slug, callable $isFree): string
    {
        $candidate = $slug;
        $number = 2;
        while (! $isFree($candidate)) {
            $candidate = $slug.'-'.$number++;
        }

        return $candidate;
    }
}
