<?php

namespace Tests\Unit;

use App\Support\ProjectTaxonomy;
use PHPUnit\Framework\TestCase;

class ProjectTaxonomyLocationTest extends TestCase
{
    public function test_duplicate_and_truncated_locations_fold_into_one_community(): void
    {
        $this->assertSame(
            'Palm Jumeirah',
            ProjectTaxonomy::publicLocationLabel('Shoreline Palm Jumeirah')
        );
        $this->assertSame(
            'Palm Jumeirah',
            ProjectTaxonomy::publicLocationLabel('Shoreline, Palm Jumeirah')
        );
        $this->assertSame(
            'Palm Jumeirah',
            ProjectTaxonomy::publicLocationLabel('Palm Jumeirah Frond P')
        );
        $this->assertSame(
            'Jumeirah & Umm Suqeim',
            ProjectTaxonomy::publicLocationLabel('Umm Suqeim')
        );
        $this->assertSame(
            'Jumeirah & Umm Suqeim',
            ProjectTaxonomy::publicLocationLabel('Jumeirah & Umm Suqeim')
        );
        $this->assertSame(
            'Arabian Ranches',
            ProjectTaxonomy::publicLocationLabel('Arabian Ranches — Saheel')
        );
        $this->assertSame(
            'Arabian Ranches',
            ProjectTaxonomy::publicLocationLabel('Arabian Ranches Saheel')
        );
        $this->assertSame(
            'Downtown & Bay',
            ProjectTaxonomy::publicLocationLabel('downtown dubai')
        );
    }

    public function test_service_names_are_not_shown_as_locations(): void
    {
        $this->assertNull(ProjectTaxonomy::publicLocationLabel('Kitchen Renovation'));
        $this->assertNull(ProjectTaxonomy::publicLocationLabel('Villa Renovation'));
        $this->assertNull(ProjectTaxonomy::publicLocationLabel('Penthouse Renovation'));
        $this->assertSame(
            'Palm Jumeirah',
            ProjectTaxonomy::publicLocationLabel(
                'Home Renovation',
                'shoreline-13-luxury-apartment-renovation-palm-jumeirah',
                'Shoreline 13 – Luxury Apartment Renovation, Palm Jumeirah'
            )
        );
    }

    public function test_unmapped_places_keep_their_name(): void
    {
        $this->assertSame('Al Quoz', ProjectTaxonomy::publicLocationLabel('Al Quoz'));
    }
}
