/**
 * Site-wide Centralized Contact & Social Channels Configuration
 * Modify contact numbers, handles, emails, and chat URLs here to automatically reflect across all pages site-wide.
 */

// Legacy flat config — kept for backward compatibility with existing pages
export const CONTACT_CONFIG = {
    whatsapp: {
        number: '+447784653904',
        displayNumber: '+44 7784 653904',
        getChatUrl: (customText = '') => {
            const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
            const text = encodeURIComponent(customText || defaultMsg);
            return `https://wa.me/447784653904?text=${text}`;
        }
    },
    telegram: {
        handle: '@pepmake',
        displayHandle: '@pepmake',
        getChatUrl: (customText = '') => {
            const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
            const text = encodeURIComponent(customText || defaultMsg);
            return `https://t.me/pepmake?text=${text}`;
        },
        groupUrl: 'https://t.me/pepmake'
    },
    email: {
        support: 'support@pepmake.com',
        orders: 'support@pepmake.com',
        custom: 'support@pepmake.com',
        partner: 'support@pepmake.com'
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
                url: `https://wa.me/447784653904?text=${encodeURIComponent('Hi PEPMAKE, I have a question.')}`,
                subtitle: 'Global inquiries · 24h response'
            },
            {
                label: 'Calar (Global Support)',
                value: '+44 7724 592325',
                url: `https://wa.me/447724592325?text=${encodeURIComponent('Hi PEPMAKE, customs & logistics inquiry.')}`,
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
                value: '@@pepmake',
                url: 'https://t.me/pepmake',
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
                value: 'support@pepmake.com',
                url: 'mailto:support@pepmake.com',
                subtitle: 'Documentation · 12h response'
            }
        ]
    }
];

export default CONTACT_CONFIG;
