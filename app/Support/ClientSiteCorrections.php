<?php

namespace App\Support;

use App\Models\Review;
use App\Models\Setting;

class ClientSiteCorrections
{
    public static function apply(): void
    {
        $phoneDigits = SiteContact::digits((string) Setting::get('contact_phone', ''));
        if ($phoneDigits === '' || $phoneDigits === SiteContact::LEGACY_DIGITS) {
            Setting::set('contact_phone', SiteContact::DISPLAY_PHONE);
        }

        $whatsappDigits = SiteContact::digits((string) Setting::get('whatsapp_number', ''));
        if ($whatsappDigits === '' || $whatsappDigits === SiteContact::LEGACY_DIGITS) {
            Setting::set('whatsapp_number', SiteContact::WHATSAPP_DIGITS);
        }

        $heading = (string) Setting::get('reviews_heading', '');
        if (preg_match('/what\s+our\s+clients\s+say/i', $heading) === 1) {
            Setting::set('reviews_heading', 'What Clients Say.');
        }

        Review::query()
            ->where('review', 'like', '%One studio handled everything%')
            ->each(function (Review $review): void {
                $review->review = str_replace(
                    'One studio handled everything',
                    'One team handled everything',
                    (string) $review->review
                );
                $review->save();
            });
    }
}
