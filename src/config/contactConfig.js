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
    }
};

export default CONTACT_CONFIG;
