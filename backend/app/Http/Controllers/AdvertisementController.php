<?php

namespace App\Http\Controllers;

use App\Models\Advertisement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdvertisementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'placement' => ['nullable', 'string', Rule::in(['home_banner', 'results_sidebar'])],
        ]);
        $placements = isset($filters['placement']) ? [$filters['placement']] : ['home_banner', 'results_sidebar'];
        $advertisements = [];

        foreach ($placements as $placement) {
            $advertisement = Advertisement::active()->where('placement', $placement)
                ->with(['business:id,name,slug,is_demo,description,category_id', 'business.category:id,name'])
                ->orderByDesc('priority')->orderBy('created_at')->orderBy('id')->first();

            if ($advertisement) {
                $advertisements[] = [
                    'id' => $advertisement->id,
                    'image_path' => $advertisement->image_path,
                    'alt_text' => $advertisement->alt_text,
                    'destination' => $advertisement->destination ?: '/bizneset/'.$advertisement->business->slug,
                    'placement' => $advertisement->placement,
                    'expires_at' => $advertisement->ends_at->toIso8601String(),
                    'business' => [
                        ...$advertisement->business->only(['id', 'name', 'slug', 'is_demo']),
                        // For the home banner's text column (the card clamps it to two lines).
                        'category' => $advertisement->business->category?->name,
                        'summary' => $advertisement->business->description
                            ? self::summary($advertisement->business->description) : null,
                    ],
                ];
            }
        }

        $serverTime = now()->toIso8601String();
        foreach ($advertisements as &$advertisement) {
            $advertisement['server_time'] = $serverTime;
        }

        return response()->json(['data' => $advertisements])->header('Cache-Control', 'no-store');
    }

    /** The description up to the last whole word within the limit, then "…". */
    public static function summary(string $text, int $limit = 160): string
    {
        $text = trim(preg_replace('/\s+/u', ' ', $text));
        if (mb_strlen($text) <= $limit) {
            return $text;
        }

        $cut = mb_substr($text, 0, $limit + 1);
        $space = mb_strrpos($cut, ' ');
        $cut = $space ? mb_substr($cut, 0, $space) : mb_substr($text, 0, $limit);

        return rtrim($cut, " \t,;:.!?–—-").'…';
    }
}
