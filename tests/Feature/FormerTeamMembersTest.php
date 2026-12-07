<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Support\FormerTeamMembers;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FormerTeamMembersTest extends TestCase
{
    use RefreshDatabase;

    public function test_meet_the_team_omits_people_who_have_left(): void
    {
        $this->get(route('about'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/About')
                ->where('team.members', function ($members): bool {
                    $names = collect($members)->pluck('name');

                    return $names->contains('Marco Tedeschi')
                        && $names->doesntContain('Nicola Spessato')
                        && $names->doesntContain('Albina Dinislamova');
                }));
    }

    public function test_a_stored_about_page_also_drops_former_members(): void
    {
        Page::query()->create([
            'slug' => 'about',
            'title' => 'About',
            'sections' => [
                'team' => [
                    'heading' => 'Meet The Team',
                    'members' => [
                        ['name' => 'Marco Tedeschi', 'role' => 'CEO'],
                        ['name' => 'Nicola Spessato', 'role' => 'Key Account Manager'],
                        ['name' => 'Albina Dinislamova', 'role' => 'Draughtsman'],
                    ],
                ],
            ],
        ]);

        FormerTeamMembers::apply();

        $names = collect(Page::query()->where('slug', 'about')->first()->sections['team']['members'])
            ->pluck('name')
            ->all();

        $this->assertSame(['Marco Tedeschi'], $names);

        $this->get(route('about'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('team.members', fn ($members) => collect($members)->pluck('name')->all() === ['Marco Tedeschi']));
    }
}
