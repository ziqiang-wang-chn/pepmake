/**
 * Site-wide Centralized Contact & Social Channels Configuration
 * Modify contact numbers, handles, emails, and chat URLs here to automatically reflect across all pages site-wide.
 */

// ── Single source of truth for contact channels ──
// Email templates (functions/_utils/email.js) and every page read from here,
// so changing a number/handle/email updates the whole site at once.
export const WHATSAPP_NUMBERS = ['447784653904', '8615933534430'];
export const TELEGRAM_HANDLE = '@pepmake';
export const TELEGRAM_USERNAME = TELEGRAM_HANDLE.replace('@', '');
export const MESSENGER_USERNAME = 'com.pepmake'; // Facebook Page / Messenger username → https://m.me/com.pepmake
export const SUPPORT_EMAIL = 'support@pepmake.com';

/**
 * Pick one of the WhatsApp numbers at random (used by email templates
 * so different customers land on different support agents).
 */
export function getRandomWhatsAppNumber() {
    return WHATSAPP_NUMBERS[Math.floor(Math.random() * WHATSAPP_NUMBERS.length)];
}

// Legacy flat config — kept for backward compatibility with existing pages
export const CONTACT_CONFIG = {
    whatsapp: {
        number: `+${WHATSAPP_NUMBERS[0]}`,
        displayNumber: '+44 7784 653904',
        getChatUrl: (customText = '', number = WHATSAPP_NUMBERS[0]) => {
            const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
            const text = encodeURIComponent(customText || defaultMsg);
            return `https://wa.me/${number}?text=${text}`;
        }
    },
    telegram: {
        handle: TELEGRAM_HANDLE,
        displayHandle: TELEGRAM_HANDLE,
        getChatUrl: (customText = '') => {
            const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
            const text = encodeURIComponent(customText || defaultMsg);
            return `https://t.me/${TELEGRAM_USERNAME}?text=${text}`;
        },
        groupUrl: `https://t.me/${TELEGRAM_USERNAME}`
    },
    messenger: {
        handle: `@${MESSENGER_USERNAME}`,
        displayHandle: `@${MESSENGER_USERNAME}`,
        getChatUrl: () => `https://m.me/${MESSENGER_USERNAME}`
    },
    email: {
        support: SUPPORT_EMAIL,
        orders: 'orders@pepmake.com',
        custom: SUPPORT_EMAIL,
        partner: SUPPORT_EMAIL
    },
    social: {
        facebook: 'https://www.facebook.com/com.pepmake', // Facebook: /com.pepmake
        instagram: 'https://instagram.com/com.pepmake',   // Instagram: @com.pepmake
        tiktok: 'https://tiktok.com/@pepmake.com',        // TikTok: @pepmake.com
    },
    phone: {
        number: '+44 7784 653904',
        hours: 'Mon - Sat: 08:00 - 20:00 (UTC+8)'
    },
    address: {
        street: 'Building 4, High-Tech Bio-Pharmaceutical Park, Pudong District',
        city: 'Shanghai',
        country: 'China'
    },
    factoryVideos: [
        { id: 'video-1', title: 'Automated Fmoc Solid-Phase Peptide Synthesis (SPPS) Workshop', subtitle: 'Real-time footage of automated multi-channel peptide synthesizers in cleanroom facility.', category: 'Synthesis Facility', youtubeId: 'PIItkYsGvlQ', url: 'https://youtube.com/shorts/PIItkYsGvlQ', duration: 'Shorts', poster: 'https://img.youtube.com/vi/PIItkYsGvlQ/hqdefault.jpg' },
        { id: 'video-2', title: 'High-Precision HPLC Chromatographic & Mass Spectrometry Lab', subtitle: 'Analytical testing protocol for batch purity, TFA counterion release, and MS identity check.', category: 'Quality Control', youtubeId: 'V3V0v14t2es', url: 'https://youtube.com/shorts/V3V0v14t2es', duration: 'Shorts', poster: 'https://img.youtube.com/vi/V3V0v14t2es/hqdefault.jpg' },
        { id: 'video-3', title: 'Class-100 Sterile Lyophilization & Cleanroom Vials Packaging Line', subtitle: 'Freeze-drying process under aseptic ISO 5 cleanroom environment for long-term stability.', category: 'Aseptic Packaging', youtubeId: '2SvJ3Kjr65Y', url: 'https://youtube.com/shorts/2SvJ3Kjr65Y', duration: 'Shorts', poster: 'https://img.youtube.com/vi/2SvJ3Kjr65Y/hqdefault.jpg' },
        { id: 'video-4', title: 'Automated Cold-Chain Storage & Global Logistics Dispatch Center', subtitle: 'Cold-chain storage at -20°C / -80°C and express temperature-monitored shipping preparation.', category: 'Cold-Chain Logistics', youtubeId: 'pkoXr5TAyCo', url: 'https://youtube.com/shorts/pkoXr5TAyCo', duration: 'Shorts', poster: 'https://img.youtube.com/vi/pkoXr5TAyCo/hqdefault.jpg' }
    ]
};

/**
 * Contact page channel groups.
 * Each group has a platform, label, color, and a list of contacts.
 * Single-contact groups render as direct links (no accordion needed).
 * Multi-contact groups expand to show sub-items on click.
 *
 * To add a new contact: just push an object to the contacts array.
 */
export const CONTACT_GROUPS = [
    {
        platform: 'whatsapp',
        label: 'WhatsApp',
        color: '#25D366',
        contacts: [
            {
                label: 'Bella (Global Support)',
                value: '+44 7784 653904',
                url: `https://wa.me/${WHATSAPP_NUMBERS[0]}?text=${encodeURIComponent('Hi PEPMAKE, I have a question.')}`,
                subtitle: 'Global inquiries · 24h response'
            },
            {
                label: 'Calar (Global Support)',
                value: '+86 159 3353 4430',
                url: `https://wa.me/${WHATSAPP_NUMBERS[1]}?text=${encodeURIComponent('Hi PEPMAKE, customs & logistics inquiry.')}`,
                subtitle: 'Global inquiries · 24h response'
            }
        ]
    },
    {
        platform: 'telegram',
        label: 'Telegram',
        color: '#24A1DE',
        contacts: [
            {
                label: 'Zane ',
                value: TELEGRAM_HANDLE,
                url: `https://t.me/${TELEGRAM_USERNAME}`,
                subtitle: 'Direct chat with PEPMAKE · 24h response'
            }
        ]
    },
    {
        platform: 'email',
        label: 'Email',
        color: 'var(--accent-color)',
        contacts: [
            {
                label: 'Support',
                value: SUPPORT_EMAIL,
                url: `mailto:${SUPPORT_EMAIL}`,
                subtitle: 'Documentation · 12h response'
            }
        ]
    }
];

export default CONTACT_CONFIG;
