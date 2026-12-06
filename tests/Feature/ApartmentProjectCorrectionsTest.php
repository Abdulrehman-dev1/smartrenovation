<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Project;
use App\Support\ApartmentProjectCorrections;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApartmentProjectCorrectionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_marina_apartments_are_taken_out_of_villas_and_drop_the_villa_label(): void
    {
        $villaId = Category::query()->where('slug', 'villa')->value('id');

        Project::query()->create([
            'slug' => 'marina-heights-4004',
            'name' => 'Marina Heights 4004',
            'subtitle' => 'Full Apartment Villa',
            'description' => '<h2>Bespoke Apartment Renovation</h2><p>A complete villa renovation in Dubai Marina.</p>',
            'category_id' => $villaId,
            'status' => 'published',
        ]);
        Project::query()->create([
            'slug' => 'marina-park-island-apartment-renovation',
            'name' => 'Marina Park Island – Apartment Renovation',
            'description' => '<p>This villa in Dubai Marina is an apartment renovation.</p>',
            'meta_description' => 'Villa renovation at Marina Park Island.',
            'category_id' => $villaId,
            'status' => 'published',
        ]);
        Project::query()->create([
            'slug' => 'villa-alex',
            'name' => 'Villa Alex',
            'description' => 'Villa Alex is a complete villa renovation.',
            'category_id' => $villaId,
            'status' => 'published',
        ]);

        ApartmentProjectCorrections::apply();

        $apartmentId = Category::query()->where('slug', 'apartment')->value('id');
        $heights = Project::query()->where('slug', 'marina-heights-4004')->first();
        $park = Project::query()->where('slug', 'marina-park-island-apartment-renovation')->first();
        $alex = Project::query()->where('slug', 'villa-alex')->first();

        $this->assertSame($apartmentId, $heights->category_id);
        $this->assertSame('Full Apartment', $heights->subtitle);
        $this->assertStringNotContainsStringIgnoringCase('villa', (string) $heights->description);
        $this->assertStringContainsString('apartment renovation', (string) $heights->description);

        $this->assertSame($apartmentId, $park->category_id);
        $this->assertStringNotContainsStringIgnoringCase('villa', (string) $park->description);
        $this->assertStringNotContainsStringIgnoringCase('villa', (string) $park->meta_description);

        $this->assertSame($villaId, $alex->category_id);
        $this->assertSame('Villa Alex is a complete villa renovation.', $alex->description);
    }
}
