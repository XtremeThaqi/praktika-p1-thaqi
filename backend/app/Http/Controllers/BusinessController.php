<?php

namespace App\Http\Controllers;

use App\Http\Requests\BusinessIndexRequest;
use App\Http\Resources\BusinessResource;
use App\Models\Business;
use App\Models\BusinessSlugRedirect;
use App\Support\SearchText;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BusinessController extends Controller
{
    public function index(BusinessIndexRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();
        $query = Business::published()->with(['category', 'settlement', 'images']);

        if ($request->filled('q')) {
            $search = SearchText::likePattern($filters['q']);
            $query->where(function (Builder $businesses) use ($search) {
                $businesses->whereRaw("LOWER(name) LIKE ? ESCAPE '!'", [$search])
                    ->orWhereRaw("LOWER(description) LIKE ? ESCAPE '!'", [$search]);
            });
        }

        if (! empty($filters['category'])) {
            $query->whereHas('category', fn (Builder $categories) => $categories->where('slug', $filters['category']));
        }
        if (! empty($filters['settlement'])) {
            $query->whereHas(
                'settlement',
                fn (Builder $settlements) => $settlements->where('slug', $filters['settlement'])
            );
        }
        if (! empty($filters['service'])) {
            $query->whereHas('services', fn (Builder $services) => $services->where('slug', $filters['service']));
        }
        if ($request->boolean('has_website')) {
            $query->whereNotNull('website')->whereRaw("TRIM(website) <> ''");
        }
        if ($request->boolean('has_hours')) {
            $query->has('hours');
        }

        switch ($filters['sort'] ?? 'name_asc') {
            case 'name_desc':
                $query->orderByDesc('name');
                break;
            case 'newest':
                $query->orderByDesc('created_at');
                break;
            default:
                $query->orderBy('name');
        }

        $businesses = $query->orderBy('id')->paginate(12)
            ->withPath('/api/businesses')->withQueryString();

        return BusinessResource::collection($businesses);
    }

    /** Six businesses for the home page: first those marked "I veçuar", then the newest others. */
    public function featured(): AnonymousResourceCollection
    {
        $limit = 6;
        $newest = fn (bool $featured, int $count) => Business::published()
            ->where('is_featured', $featured)
            ->with(['category', 'settlement', 'images'])
            ->orderByDesc('created_at')->orderByDesc('id')
            ->limit($count)->get();

        $businesses = $newest(true, $limit);
        if ($businesses->count() < $limit) {
            $businesses = $businesses->concat($newest(false, $limit - $businesses->count()));
        }

        return BusinessResource::collection($businesses);
    }

    public function show(string $slug): BusinessResource|JsonResponse
    {
        $business = Business::published()
            ->with(['category', 'settlement', 'services', 'hours', 'images'])
            ->where('slug', $slug)->first();

        if (! $business) {
            // An old slug redirects to the current one. The address has no domain, so the
            // browser stays on the Vercel site and doesn't go to the backend directly.
            $current = BusinessSlugRedirect::where('old_slug', $slug)
                ->whereHas('business', fn (Builder $businesses) => $businesses->published())
                ->with('business:id,slug')->firstOrFail()->business;

            return response()->json(['slug' => $current->slug], 301, [
                'Location' => '/api/businesses/'.rawurlencode($current->slug),
            ]);
        }

        return new BusinessResource($business);
    }
}
