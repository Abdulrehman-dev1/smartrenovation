<?php

namespace Tests\Unit;

use App\Models\Award;
use Tests\TestCase;

class AwardCoverTest extends TestCase
{
    public function test_the_2026_boutique_award_uses_the_corrected_photo(): void
    {
        $award = new Award([
            'title' => 'Boutique Firm Of The Year',
            'year' => '2026',
            'cover_image' => 'awards/8/cover/old.jpg',
        ]);

        $this->assertStringContainsString('/assets/img/awards/ala-2026.jpg', (string) $award->coverUrl());
    }

    public function test_other_awards_keep_their_uploaded_cover(): void
    {
        $award = new Award([
            'title' => 'Boutique Firm Of The Year',
            'year' => '2025',
            'cover_image' => 'awards/9/cover/photo.jpg',
        ]);

        $url = (string) $award->coverUrl();

        $this->assertStringContainsString('awards/9/cover/photo.jpg', $url);
        $this->assertStringNotContainsString('ala-2026.jpg', $url);
    }
}
