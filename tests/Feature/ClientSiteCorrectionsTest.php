<?php

namespace Tests\Feature;

use App\Models\Review;
use App\Models\Setting;
use App\Support\ClientSiteCorrections;
use App\Support\ReviewsContent;
use App\Support\SiteContact;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientSiteCorrectionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_legacy_personal_number_is_replaced_with_the_crm_line(): void
    {
        Setting::set('contact_phone', '+971 56 790 7213');
        Setting::set('whatsapp_number', '971567907213');

        $contact = SiteContact::shared();

        $this->assertSame('+971 56 411 6390', $contact['phone']);
        $this->assertSame('tel:+971564116390', $contact['callLink']);
        $this->assertSame('971564116390', $contact['whatsapp']);
        $this->assertSame('https://wa.me/971564116390', $contact['whatsappLink']);
    }

    public function test_a_different_saved_number_is_left_alone(): void
    {
        Setting::set('contact_phone', '+971 50 111 2222');
        Setting::set('whatsapp_number', '971501112222');

        $contact = SiteContact::shared();

        $this->assertSame('+971 50 111 2222', $contact['phone']);
        $this->assertSame('https://wa.me/971501112222', $contact['whatsappLink']);
    }

    public function test_reviews_heading_drops_the_stray_our(): void
    {
        Setting::set('reviews_heading', 'What Our Clients Say.');

        $this->assertSame('What Clients Say.', ReviewsContent::meta()['heading']);
    }

    public function test_stored_legacy_contact_heading_and_review_are_rewritten(): void
    {
        Setting::set('contact_phone', '+971567907213');
        Setting::set('whatsapp_number', '971567907213');
        Setting::set('reviews_heading', 'What Our Clients Say.');
        Review::query()->create([
            'star' => 5,
            'review' => 'Beautiful craftsmanship and clear communication throughout. One studio handled everything end to end.',
            'name' => 'Ahmed K.',
            'location' => 'Emirates Hills',
            'from' => 'Google',
            'status' => 'published',
        ]);

        ClientSiteCorrections::apply();

        $this->assertSame('+971 56 411 6390', Setting::get('contact_phone'));
        $this->assertSame('971564116390', Setting::get('whatsapp_number'));
        $this->assertSame('What Clients Say.', Setting::get('reviews_heading'));
        $this->assertSame(
            'Beautiful craftsmanship and clear communication throughout. One team handled everything end to end.',
            Review::query()->first()->review
        );
    }

    public function test_public_reviews_hide_studio_wording_before_the_row_is_rewritten(): void
    {
        Review::query()->create([
            'star' => 5,
            'review' => 'Beautiful craftsmanship and clear communication throughout. One studio handled everything end to end.',
            'name' => 'Ahmed K.',
            'location' => 'Emirates Hills',
            'from' => 'Google',
            'status' => 'published',
        ]);

        $cards = ReviewsContent::publishedCards();

        $this->assertStringNotContainsString('studio', $cards[0]['text']);
        $this->assertStringContainsString('One team handled everything', $cards[0]['text']);
    }
}
