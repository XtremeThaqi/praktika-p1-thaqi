<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Business extends Model
{
    protected $fillable = [
        'category_id',
        'settlement_id',
        'name',
        'slug',
        'description',
        'address',
        'phone',
        'email',
        'website',
        'social_links',
        'latitude',
        'longitude',
        'location_verified',
        'status',
        'is_featured',
        'is_demo',
    ];

    protected function casts(): array
    {
        return [
            'social_links' => 'array',
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'location_verified' => 'boolean',
            'is_featured' => 'boolean',
            'is_demo' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        // Remember the previous slug so /bizneset/{old} can redirect to the new profile URL.
        // Mass updates (Business::query()->update()) skip model events: change slugs through save().
        static::updated(function (Business $business) {
            if (! $business->wasChanged('slug')) {
                return;
            }
            BusinessSlugRedirect::where('old_slug', $business->slug)->delete();
            BusinessSlugRedirect::updateOrCreate(
                ['old_slug' => $business->getOriginal('slug')],
                ['business_id' => $business->id],
            );
        });
    }

    /** A slug is free when no business uses it now and no old link points to it. */
    public static function slugIsFree(string $slug, ?int $exceptId = null): bool
    {
        return ! static::where('slug', $slug)->when($exceptId, fn (Builder $query) => $query->whereKeyNot($exceptId))->exists()
            && ! BusinessSlugRedirect::where('old_slug', $slug)
                ->when($exceptId, fn ($query) => $query->where('business_id', '!=', $exceptId))->exists();
    }

    public function slugRedirects(): HasMany
    {
        return $this->hasMany(BusinessSlugRedirect::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function settlement(): BelongsTo
    {
        return $this->belongsTo(Settlement::class);
    }

    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class);
    }

    public function hours(): HasMany
    {
        return $this->hasMany(BusinessHour::class)->orderBy('day_of_week');
    }

    public function images(): HasMany
    {
        return $this->hasMany(BusinessImage::class)->orderBy('sort_order');
    }

    /** The picture on cards and in lists: the logo, otherwise the first photo. */
    public function mainImage(): ?BusinessImage
    {
        return $this->images->firstWhere('kind', 'logo') ?? $this->images->first();
    }

    public function advertisements(): HasMany
    {
        return $this->hasMany(Advertisement::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }
}
