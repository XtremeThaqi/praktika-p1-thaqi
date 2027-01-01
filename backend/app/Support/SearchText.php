<?php

namespace App\Support;

class SearchText
{
    /**
     * Makes the pattern for LIKE "contains this text". In LIKE, % and _ mean "anything", so we
     * put ! before them to search for the real characters. The query must say ESCAPE '!'.
     */
    public static function likePattern(string $text): string
    {
        $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($text));

        return '%'.$escaped.'%';
    }
}
