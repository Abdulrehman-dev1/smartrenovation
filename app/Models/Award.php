<?php

namespace App\Models;

use App\Support\AwardImageStorage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Award extends Model
{
    protected $fillable = [
        'title',
        'organization',
        'year',
        'cover_image',
        'status',
    ];

    protected static function booted(): void
    {
        static::deleting(function (Award $award) {
            app(AwardImageStorage::class)->deleteAll($award);
        });
    }

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function coverUrl(): ?string
    {
        $tracked = $this->trackedCoverUrl();
        if ($tracked !== null) {
            return $tracked;
        }

        if (! $this->cover_image) {
            return null;
        }

        return Storage::disk('public')->url($this->cover_image);
    }

    /**
     * The 2026 ceremony photo is served from the repo so a deploy replaces
     * the storage copy, whose backdrop still reads 2022.
     */
    private function trackedCoverUrl(): ?string
    {
        if ((string) $this->year !== '2026') {
            return null;
        }

        if (! str_contains(strtolower((string) $this->title), 'boutique firm')) {
            return null;
        }

        $relative = 'assets/img/awards/ala-2026.jpg';
        if (! is_file(public_path($relative))) {
            return null;
        }

        return asset($relative);
    }
}
