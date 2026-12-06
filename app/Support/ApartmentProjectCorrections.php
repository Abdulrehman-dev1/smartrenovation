<?php

namespace App\Support;

use App\Models\Category;
use App\Models\Project;

class ApartmentProjectCorrections
{
    /**
     * Apartments in Dubai Marina that were filed under Villas.
     *
     * @var list<string>
     */
    public const SLUGS = [
        'marina-heights-4004',
        'marina-park-island',
        'marina-park-island-apartment-renovation',
    ];

    public static function apply(): void
    {
        $apartmentId = Category::query()->where('slug', 'apartment')->value('id');
        if (! $apartmentId) {
            return;
        }

        Project::query()
            ->whereIn('slug', self::SLUGS)
            ->each(function (Project $project) use ($apartmentId): void {
                $project->category_id = $apartmentId;

                foreach (['name', 'subtitle', 'description', 'meta_title', 'meta_description'] as $field) {
                    $project->{$field} = self::withoutVillaLabel($project->{$field});
                }

                $project->save();
            });
    }

    public static function withoutVillaLabel(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return $value;
        }

        $value = preg_replace('/Full Apartment Villa/i', 'Full Apartment', $value) ?? $value;

        return preg_replace_callback('/\bvillas?\b/i', function (array $match): string {
            $word = $match[0];
            $replacement = str_ends_with(strtolower($word), 's') ? 'apartments' : 'apartment';

            if ($word === strtoupper($word)) {
                return strtoupper($replacement);
            }

            if (ctype_upper($word[0])) {
                return ucfirst($replacement);
            }

            return $replacement;
        }, $value) ?? $value;
    }
}
