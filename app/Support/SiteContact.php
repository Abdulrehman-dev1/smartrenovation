<?php

namespace App\Support;

use App\Models\Setting;

class SiteContact
{
    public const DISPLAY_PHONE = '+971 56 411 6390';

    public const WHATSAPP_DIGITS = '971564116390';

    /** Juby's personal number, replaced by the CRM line. */
    public const LEGACY_DIGITS = '971567907213';

    /**
     * Contact links + labels for public Inertia pages (from admin Settings).
     *
     * @return array{
     *     phone: string,
     *     callLink: string,
     *     whatsapp: string,
     *     whatsappLink: string,
     *     email: string,
     *     address: string,
     *     instagram: string
     * }
     */
    public static function shared(): array
    {
        $phone = self::resolvePhone(trim((string) Setting::get('contact_phone', self::DISPLAY_PHONE)));
        $whatsapp = self::resolveWhatsapp(trim((string) Setting::get('whatsapp_number', self::WHATSAPP_DIGITS)));
        $email = trim((string) Setting::get('contact_email', 'info@smartrenovation.ae'));
        $address = trim((string) Setting::get('contact_address', ''));
        $instagram = trim((string) Setting::get('social_instagram', ''));

        $telDigits = self::digits($phone);
        $callLink = $telDigits !== '' ? 'tel:+'.$telDigits : 'tel:+'.self::WHATSAPP_DIGITS;

        return [
            'phone' => $phone,
            'callLink' => $callLink,
            'whatsapp' => $whatsapp,
            'whatsappLink' => 'https://wa.me/'.$whatsapp,
            'email' => $email !== '' ? $email : 'info@smartrenovation.ae',
            'address' => $address,
            'instagram' => $instagram,
        ];
    }

    public static function resolvePhone(string $stored): string
    {
        $digits = self::digits($stored);
        if ($digits === '' || $digits === self::LEGACY_DIGITS || $digits === self::WHATSAPP_DIGITS) {
            return self::DISPLAY_PHONE;
        }

        return $stored;
    }

    public static function resolveWhatsapp(string $stored): string
    {
        $digits = self::digits($stored);
        if ($digits === '' || $digits === self::LEGACY_DIGITS) {
            return self::WHATSAPP_DIGITS;
        }

        return $digits;
    }

    public static function digits(string $value): string
    {
        return preg_replace('/\D/', '', $value) ?? '';
    }
}
