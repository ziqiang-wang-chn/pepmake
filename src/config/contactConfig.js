/**
 * Site-wide Centralized Contact & Social Channels Configuration
 *
 * WhatsApp numbers are deliberately NOT in this file. The real numbers live in
 * functions/_utils/whatsapp.js (server-only) and every WhatsApp CTA points at
 * /api/whatsapp?agent=<id>, which resolves the number server-side and 302s to
 * wa.me. This bundle therefore ships only masked display strings and opaque
 * agent ids. The destination number is sent in the redirect's Location header.
 */

// -- Single source of truth for public handles / addresses --
export const TELEGRAM_HANDLE = '@pepmake';
export const TELEGRAM_USERNAME = TELEGRAM_HANDLE.replace('@', '');
export const MESSENGER_USERNAME = 'com.pepmake'; // Facebook Page / Messenger username -> https://m.me/com.pepmake
export const SUPPORT_EMAIL = 'support@pepmake.com';

// Opaque redirect endpoint: the server maps agent id -> real number.
export const WHATSAPP_REDIRECT_PATH = '/api/whatsapp';

/**
 * Public WhatsApp agents.
 * `id` is the only identifier sent to the server; `displayNumber` is masked on
 * purpose (last four digits hidden). Adding an agent here requires a matching
 * id in functions/_utils/whatsapp.js.
 */
export const WHATSAPP_AGENTS = [
    {
        id: 'bella',
        label: 'Bella (Global Support)',
        displayNumber: '+44 7784 65 ••••',
        subtitle: 'Global inquiries · 24h response',
        greeting: 'Hi PEPMAKE, I have a question.'
    },
    {
        id: 'calar',
        label: 'Calar (Global Support)',
        displayNumber: '+86 159 3353 ••••',
        subtitle: 'Customs & logistics · 24h response',
        greeting: 'Hi PEPMAKE, customs & logistics inquiry.'
    },
    {
        id: 'noah',
        label: 'Noah (Global Support)',
        displayNumber: '+44 7596 32 ••••',
        subtitle: 'Global inquiries · 24h response',
        greeting: 'Hi PEPMAKE, I have a question.'
    },
    {
        id: 'aria',
        label: 'Aria (EU & UK Support)',
        displayNumber: '+44 7518 74 ••••',
        subtitle: 'EU & UK inquiries · 24h response',
        greeting: 'Hi PEPMAKE, I have an EU/UK order inquiry.'
    }
];

/**
 * Pick a random agent id (stable per checkout visit when stored in a ref).
 */
export function getRandomWhatsAppAgent() {
    return WHATSAPP_AGENTS[Math.floor(Math.random() * WHATSAPP_AGENTS.length)].id;
}

/**
 * Build a WhatsApp CTA link. The URL contains no phone number: the redirect
 * endpoint resolves the agent to a real number on the server.
 */
export function getWhatsAppChatUrl(customText = '', agentId = WHATSAPP_AGENTS[0].id) {
    const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
    const safeAgent = WHATSAPP_AGENTS.some(a => a.id === agentId) ? agentId : WHATSAPP_AGENTS[0].id;
    const text = encodeURIComponent(customText || defaultMsg);
    return WHATSAPP_REDIRECT_PATH + '?agent=' + encodeURIComponent(safeAgent) + '&text=' + text;
}

// Legacy flat config — kept for backward compatibility with existing pages
export const CONTACT_CONFIG = {
    whatsapp: {
        displayNumber: WHATSAPP_AGENTS[0].displayNumber,
        agents: WHATSAPP_AGENTS,
        getChatUrl: (customText = '', agentId = WHATSAPP_AGENTS[0].id) => getWhatsAppChatUrl(customText, agentId)
    },
    telegram: {
        handle: TELEGRAM_HANDLE,
        displayHandle: TELEGRAM_HANDLE,
        getChatUrl: (customText = '') => {
            const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
            const text = encodeURIComponent(customText || defaultMsg);
            return 'https://t.me/' + TELEGRAM_USERNAME + '?text=' + text;
        },
        groupUrl: 'https://t.me/' + TELEGRAM_USERNAME
    },
    messenger: {
        handle: '@' + MESSENGER_USERNAME,
        displayHandle: '@' + MESSENGER_USERNAME,
        getChatUrl: () => 'https://m.me/' + MESSENGER_USERNAME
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
        // Masked on purpose; the full number stays server-side.
        number: WHATSAPP_AGENTS[0].displayNumber,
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
 * To add a new contact: push an entry to WHATSAPP_AGENTS above.
 */
export const CONTACT_GROUPS = [
    {
        platform: 'whatsapp',
        label: 'WhatsApp',
        color: '#25D366',
        contacts: WHATSAPP_AGENTS.map(agent => ({
            label: agent.label,
            value: agent.displayNumber,
            url: getWhatsAppChatUrl(agent.greeting, agent.id),
            subtitle: agent.subtitle
        }))
    },
    {
        platform: 'telegram',
        label: 'Telegram',
        color: '#24A1DE',
        contacts: [
            {
                label: 'Zane ',
                value: TELEGRAM_HANDLE,
                url: 'https://t.me/' + TELEGRAM_USERNAME,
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
                url: 'mailto:' + SUPPORT_EMAIL,
                subtitle: 'Documentation · 12h response'
            }
        ]
    }
];

export default CONTACT_CONFIG;
