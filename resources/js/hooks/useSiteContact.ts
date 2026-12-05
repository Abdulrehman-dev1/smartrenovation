import { usePage } from '@inertiajs/react';
import type { SiteContact } from '@/types';

export type { SiteContact };

const defaults: SiteContact = {
    phone: '+971 56 411 6390',
    callLink: 'tel:+971564116390',
    whatsapp: '971564116390',
    whatsappLink: 'https://wa.me/971564116390',
    email: 'info@smartrenovation.ae',
    address: '',
    instagram: '',
};

export function useSiteContact(): SiteContact {
    const { siteContact } = usePage().props;
    return { ...defaults, ...siteContact };
}
