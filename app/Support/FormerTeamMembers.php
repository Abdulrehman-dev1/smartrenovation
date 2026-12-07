<?php

namespace App\Support;

use App\Models\Page;

class FormerTeamMembers
{
    /**
     * People who have left and should not appear on Meet the Team.
     *
     * @var list<string>
     */
    public const NAMES = [
        'Nicola Spessato',
        'Albina Dinislamova',
    ];

    /**
     * @param  array<string, mixed>  $team
     * @return array<string, mixed>
     */
    public static function without(array $team): array
    {
        $members = $team['members'] ?? [];
        if (! is_array($members)) {
            return $team;
        }

        $gone = array_map(strtolower(...), self::NAMES);

        $team['members'] = array_values(array_filter(
            $members,
            function (mixed $member) use ($gone): bool {
                if (! is_array($member)) {
                    return true;
                }

                $name = strtolower(trim((string) ($member['name'] ?? '')));

                return ! in_array($name, $gone, true);
            },
        ));

        return $team;
    }

    public static function apply(): void
    {
        $page = Page::query()->where('slug', 'about')->first();
        if ($page === null) {
            return;
        }

        $sections = $page->sections ?? [];
        if (! isset($sections['team']) || ! is_array($sections['team'])) {
            return;
        }

        $sections['team'] = self::without($sections['team']);
        $page->sections = $sections;
        $page->save();
    }
}
