/**
 * Site-wide Centralized Contact & Social Channels Configuration
 * Modify contact numbers, handles, emails, and chat URLs here to automatically reflect across all pages site-wide.
 */

export const CONTACT_CONFIG = {
    // Official WhatsApp Support Channel
    whatsapp: {
        number: '+8613800000000',
        displayNumber: '+86 138 0000 0000',
        getChatUrl: (customText = '') => {
            const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
            const text = encodeURIComponent(customText || defaultMsg);
            return `https://wa.me/8613800000000?text=${text}`;
        }
    },

    // Official Telegram Support & Group
    telegram: {
        handle: '@pepmake_official',
        displayHandle: '@pepmake_official',
        getChatUrl: (customText = '') => {
            const defaultMsg = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';
            const text = encodeURIComponent(customText || defaultMsg);
            return `https://t.me/pepmake_official?text=${text}`;
        },
        groupUrl: 'https://t.me/pepmake_official'
    },

    // Corporate Email Addresses
    email: {
        support: 'support@pepmake.com',
        orders: 'orders@pepmake.com',
        custom: 'custom@pepmake.com',
        partner: 'partner@pepmake.com'
    },

    // Hotline & Operating Hours
    phone: {
        number: '+86 (021) 8899-0123',
        hours: 'Mon - Sat: 08:00 - 20:00 (UTC+8)'
    },

    // Physical R&D Address
    address: {
        street: 'Building 4, High-Tech Bio-Pharmaceutical Park, Pudong District',
        city: 'Shanghai',
        country: 'China'
    },

    // 4 Real Factory Tour Videos (YouTube Shorts & Full Tour Videos)
    factoryVideos: [
        {
            id: 'video-1',
            title: 'Automated Fmoc Solid-Phase Peptide Synthesis (SPPS) Workshop',
            subtitle: 'Real-time footage of automated multi-channel peptide synthesizers in cleanroom facility.',
            category: 'Synthesis Facility',
            youtubeId: 'PIItkYsGvlQ',
            url: 'https://youtube.com/shorts/PIItkYsGvlQ',
            duration: 'Shorts',
            poster: 'https://img.youtube.com/vi/PIItkYsGvlQ/hqdefault.jpg'
        },
        {
            id: 'video-2',
            title: 'High-Precision HPLC Chromatographic & Mass Spectrometry Lab',
            subtitle: 'Analytical testing protocol for batch purity, TFA counterion release, and MS identity check.',
            category: 'Quality Control',
            youtubeId: 'V3V0v14t2es',
            url: 'https://youtube.com/shorts/V3V0v14t2es',
            duration: 'Shorts',
            poster: 'https://img.youtube.com/vi/V3V0v14t2es/hqdefault.jpg'
        },
        {
            id: 'video-3',
            title: 'Class-100 Sterile Lyophilization & Cleanroom Vials Packaging Line',
            subtitle: 'Freeze-drying process under aseptic ISO 5 cleanroom environment for long-term stability.',
            category: 'Aseptic Packaging',
            youtubeId: '2SvJ3Kjr65Y',
            url: 'https://youtube.com/shorts/2SvJ3Kjr65Y',
            duration: 'Shorts',
            poster: 'https://img.youtube.com/vi/2SvJ3Kjr65Y/hqdefault.jpg'
        },
        {
            id: 'video-4',
            title: 'Automated Cold-Chain Storage & Global Logistics Dispatch Center',
            subtitle: 'Cold-chain storage at -20°C / -80°C and express temperature-monitored shipping preparation.',
            category: 'Cold-Chain Logistics',
            youtubeId: 'pkoXr5TAyCo',
            url: 'https://youtube.com/shorts/pkoXr5TAyCo',
            duration: 'Shorts',
            poster: 'https://img.youtube.com/vi/pkoXr5TAyCo/hqdefault.jpg'
        }
    ]
};

export default CONTACT_CONFIG;
