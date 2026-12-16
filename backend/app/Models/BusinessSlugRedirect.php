<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BusinessSlugRedirect extends Model
{
    protected $fillable = ['business_id', 'old_slug'];

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }
}
