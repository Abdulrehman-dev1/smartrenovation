<?php

use App\Models\Award;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Storage;

return new class extends Migration
{
    /**
     * Copy the corrected 2026 photo over the stored cover.
     */
    public function up(): void
    {
        $source = public_path('assets/img/awards/ala-2026.jpg');
        if (! is_file($source)) {
            return;
        }

        Award::query()
            ->where('year', '2026')
            ->where('title', 'like', '%Boutique Firm%')
            ->each(function (Award $award) use ($source): void {
                if (! is_string($award->cover_image) || $award->cover_image === '') {
                    return;
                }

                $destination = Storage::disk('public')->path($award->cover_image);
                if (! is_dir(dirname($destination))) {
                    return;
                }

                copy($source, $destination);
            });
    }

    public function down(): void
    {
        // The previous cover is not kept.
    }
};
