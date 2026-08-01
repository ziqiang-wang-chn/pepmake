import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '../i18n';
import { CONTACT_GROUPS } from '../config/contactConfig';
import CountryFlagSelect from '../components/CountryFlagSelect';
import '../styles/pages/contact.css';

// ── Channel Icons ──────────────────────────────────

const WhatsAppIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.503-5.733-1.464L0 24zm6.59-4.846c1.6.95 3.198 1.451 4.797 1.453 5.485.002 9.948-4.412 9.95-9.833.001-2.627-1.02-5.1-2.875-6.958C16.602 1.957 14.135.938 11.999.937A9.873 9.873 0 0 0 2.155 10.77c-.002 1.637.426 3.238 1.242 4.673l-.997 3.645 3.746-.981.18-.108c.001 0 0 0 0 0z"/>
    </svg>
);

const TelegramIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
        <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.16l-1.97 9.28c-.15.67-.54.83-1.1.52l-3.02-2.22-1.46 1.4c-.16.16-.3.3-.61.3l.22-3.07 5.59-5.05c.24-.22-.05-.34-.37-.13l-6.91 4.35-2.98-.93c-.65-.2-.66-.65.14-.96l11.64-4.49c.54-.2 1.01.13.83.9.03 0 0 0 0 0z"/>
    </svg>
);

const ChannelIcon = ({ platform, color }) => {
    const style = {
        width: 44, height: 44, borderRadius: '50%',
        backgroundColor: color === 'var(--accent-color)' ? 'rgba(13,148,136,0.12)' : `${color}1f`,
        color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
    };
    if (platform === 'whatsapp') return <div style={style}><WhatsAppIcon /></div>;
    if (platform === 'telegram') return <div style={style}><TelegramIcon /></div>;
    return <div style={{ ...style, fontSize: '1.2rem' }}>📧</div>;
};

// ── Component ──────────────────────────────────────

export default function Contact() {
    const { t } = useI18n();
    const [searchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState('company');
    const [partners, setPartners] = useState([]);
    const [partnerCountry, setPartnerCountry] = useState('');
    const [partnerId, setPartnerId] = useState('');
    const [pName, setPName] = useState('');
    const [pEmail, setPEmail] = useState('');
    const [pWhatsapp, setPWhatsapp] = useState('');
    const [pTelegram, setPTelegram] = useState('');
    const [pRequirement, setPRequirement] = useState('');
    const [pWebsite, setPWebsite] = useState('');
    const [pSubmitting, setPSubmitting] = useState(false);
    const [pSubmitted, setPSubmitted] = useState(false);
    const [pError, setPError] = useState('');

    // Country options with flag codes, derived from active regional partners
    const partnerCountries = [...new Set(partners.map(p => p.country).filter(Boolean))].sort();
    const codeByCountry = {};
    partners.forEach(p => {
        if (p.country && p.code) codeByCountry[p.country] = p.code;
    });

    // Load regional partners + honor query params from homepage partner cards
    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab === 'partner') setActiveTab('partner');
        const country = searchParams.get('country');
        const pid = searchParams.get('partner');
        fetch('/api/regional-partners')
            .then(res => res.json())
            .then(data => {
                const list = (data && data.partners) || [];
                setPartners(list);
                if (country) setPartnerCountry(country);
                if (pid && list.some(p => String(p.id) === pid)) setPartnerId(pid);
            })
            .catch(() => {});
    }, [searchParams]);

    // Prefill from localStorage
    useEffect(() => {
        try {
            setPName(localStorage.getItem('pepmake_pc_name') || '');
            setPEmail(localStorage.getItem('pepmake_pc_email') || '');
            setPWhatsapp(localStorage.getItem('pepmake_pc_wa') || '');
        } catch {}
    }, []);

    // Reset partner selection when country changes
    useEffect(() => {
        const inCountry = partners.filter(p => p.country === partnerCountry);
        if (partnerId && !inCountry.some(p => String(p.id) === partnerId)) setPartnerId('');
    }, [partnerCountry, partners, partnerId]);
    const [expanded, setExpanded] = useState(null); // which group id is expanded
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [socialType, setSocialType] = useState('WhatsApp');
    const [handle, setHandle] = useState('');
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    const validate = () => {
        const errors = {};
        if (!name.trim()) errors.name = 'Please enter your full name.';
        if (!email.trim()) errors.email = 'Please enter your email address.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.';
        if (!message.trim()) errors.message = 'Please enter your message.';
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitError('');
        if (!validate()) return;
        try {
            const res = await fetch('/api/contact/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, channel: socialType, handle, message })
            });
            const data = await res.json();
            if (data.success) { setSubmitted(true); }
            else { setSubmitError(data.error || 'Failed to save message.'); }
        } catch (err) {
            console.error('Contact submission error:', err);
            setSubmitError('Network error. Please try again or contact us directly.');
        } finally { setIsSubmitting(false); }
    };

    const getHandlePlaceholder = () => {
        if (socialType === 'WhatsApp') return 'e.g. +1 234 567 8900';
        if (socialType === 'Telegram') return 'e.g. @username_handle';
        return 'e.g. name@institution.com';
    };

    // Shared card styles
    const cardBase = {
        display: 'flex', alignItems: 'center', gap: 16,
        padding: '18px 20px', borderRadius: 'var(--border-radius-md)',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        textDecoration: 'none', transition: 'all 0.2s ease',
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)', cursor: 'pointer'
    };

    return (
        <>
            <Helmet>
                <title>{t('contact.title')}</title>
                <meta name="description" content={t('contact.desc')} />
            </Helmet>

            <section className="page-hero" style={{ padding: '80px 0 40px 0', backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-light)' }}>
                <div className="section-container" style={{ textAlign: 'center', maxWidth: '760px' }}>
                    <span className="badge" style={{ color: 'var(--accent-color)', fontWeight: 700, letterSpacing: '0.12em', fontSize: '0.8rem' }}>SUPPORT</span>
                    <h1 className="page-title" style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--text-primary)', margin: '10px 0 12px 0' }}>{t('contact.h1')}</h1>
                    <p className="page-subtitle" style={{ fontSize: '1rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                        Reach out to our scientific representatives or join our community channels for batch updates and volume inquiries.
                    </p>
                </div>
            </section>

            <section className="contact-details-section" style={{ padding: '60px 0 80px 0', backgroundColor: 'var(--bg-primary)' }}>
                <div className="section-container">
                                        <div style={{ display: 'flex', gap: '10px', marginBottom: '28px', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => setActiveTab('company')} style={{ padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', background: activeTab === 'company' ? 'var(--accent-color)' : 'var(--bg-secondary)', borderColor: activeTab === 'company' ? 'var(--accent-color)' : 'var(--border-color)', color: activeTab === 'company' ? '#ffffff' : 'var(--text-secondary)', transition: 'all 0.2s' }}>
                            {t('contact.tabCompany')}
                        </button>
                        <button type="button" onClick={() => setActiveTab('partner')} style={{ padding: '12px 22px', borderRadius: 'var(--border-radius-sm)', border: '1px solid', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', background: activeTab === 'partner' ? 'var(--accent-color)' : 'var(--bg-secondary)', borderColor: activeTab === 'partner' ? 'var(--accent-color)' : 'var(--border-color)', color: activeTab === 'partner' ? '#ffffff' : 'var(--text-secondary)', transition: 'all 0.2s' }}>
                            {t('contact.tabPartner')}
                        </button>
                    </div>

<div className="contact-layout-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '40px', alignItems: 'start' }}>

                        {/* Left Side: Contact Groups Accordion */}
                        <div className="contact-channels-info">
                            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Direct Messaging Channels</h2>
                            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '24px' }}>
                                Connect with our local representatives for fast responses regarding custom synthesis, shipping, or COA verification.
                            </p>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {CONTACT_GROUPS.map((group, gi) => {
                                    const hasMultiple = group.contacts.length > 1;
                                    const isOpen = expanded === gi;
                                    const hoverColor = group.color === 'var(--accent-color)' ? 'var(--accent-color)' : group.color;
                                    const expandColor = group.color === 'var(--accent-color)' ? '#0d9488' : group.color;

                                    // Single contact → direct link, no accordion
                                    if (!hasMultiple) {
                                        const c = group.contacts[0];
                                        return (
                                            <a key={gi} href={c.url} target="_blank" rel="noopener noreferrer"
                                                className="contact-channel-card"
                                                style={cardBase}
                                                onMouseEnter={e => { e.currentTarget.style.borderColor = hoverColor; e.currentTarget.style.boxShadow = `0 6px 18px ${hoverColor}26`; }}
                                                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(15, 23, 42, 0.03)'; }}>
                                                <ChannelIcon platform={group.platform} color={group.color} />
                                                <div style={{ flex: 1 }}>
                                                    <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 2px 0' }}>{c.label}</h4>
                                                    <span style={{ fontSize: '0.78rem', color: group.color, fontWeight: 600, display: 'block', marginBottom: '2px' }}>{c.value}</span>
                                                    {c.subtitle && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>{c.subtitle}</p>}
                                                </div>
                                                <span style={{ fontSize: '1.1rem', color: group.color, fontWeight: 700, marginLeft: 8 }}>↗</span>
                                            </a>
                                        );
                                    }

                                    // Multiple contacts → accordion
                                    return (
                                        <div key={gi}>
                                            <div className="contact-channel-card"
                                                onClick={() => setExpanded(isOpen ? null : gi)}
                                                style={{
                                                    ...cardBase,
                                                    borderColor: isOpen ? expandColor : 'var(--border-color)',
                                                    boxShadow: isOpen ? `0 6px 18px ${expandColor}26` : '0 2px 8px rgba(15, 23, 42, 0.03)'
                                                }}
                                                onMouseEnter={e => { if (!isOpen) { e.currentTarget.style.borderColor = hoverColor; e.currentTarget.style.boxShadow = `0 6px 18px ${hoverColor}26`; } }}
                                                onMouseLeave={e => { if (!isOpen) { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(15, 23, 42, 0.03)'; } }}>
                                                <ChannelIcon platform={group.platform} color={group.color} />
                                                <div style={{ flex: 1 }}>
                                                    <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                                                        {group.label}
                                                    </h4>
                                                    <span style={{ fontSize: '0.78rem', color: group.color, fontWeight: 600 }}>
                                                        {group.contacts.length} contacts
                                                    </span>
                                                </div>
                                                <span style={{ fontSize: '1.1rem', color: group.color, fontWeight: 700, marginLeft: 8, transition: 'transform 0.2s ease', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
                                            </div>

                                            {isOpen && (
                                                <div style={{ marginLeft: 12, borderLeft: `2px solid ${expandColor}33`, paddingLeft: 12, marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                                    {group.contacts.map((c, ci) => (
                                                        <a key={ci} href={c.url} target="_blank" rel="noopener noreferrer"
                                                            className="contact-channel-card"
                                                            style={{
                                                                ...cardBase, padding: '14px 16px'
                                                            }}
                                                            onMouseEnter={e => { e.currentTarget.style.borderColor = hoverColor; }}
                                                            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-color)'; }}>
                                                            <div style={{ flex: 1 }}>
                                                                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 2px 0' }}>{c.label}</h4>
                                                                <span style={{ fontSize: '0.76rem', color: group.color, fontWeight: 600, display: 'block' }}>{c.value}</span>
                                                                {c.subtitle && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>{c.subtitle}</p>}
                                                            </div>
                                                            <span style={{ fontSize: '0.9rem', color: group.color, fontWeight: 700 }}>↗</span>
                                                        </a>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Right Side: Message Form (unchanged) */}
                        <div className="contact-form-panel" style={{ display: activeTab === 'company' ? 'block' : 'none', padding: '32px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', boxShadow: '0 12px 32px rgba(15, 23, 42, 0.04)' }}>
                            {!submitted ? (
                                <>
                                    <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>Send a Quick Message</h3>
                                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.5 }}>
                                        Leave your message below and a local representative will contact you via your preferred platform.
                                    </p>

                                    <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Your Full Name *</label>
                                            <input type="text" placeholder="e.g. Dr. Jane Doe" value={name}
                                                onChange={e => { setName(e.target.value); setFieldErrors(prev => ({ ...prev, name: '' })); }}
                                                style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                            {fieldErrors.name && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginTop: 4 }}>{fieldErrors.name}</div>}
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Email Address *</label>
                                            <input type="email" placeholder="e.g. name@institution.edu" value={email}
                                                onChange={e => { setEmail(e.target.value); setFieldErrors(prev => ({ ...prev, email: '' })); }}
                                                style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                            {fieldErrors.email && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginTop: 4 }}>{fieldErrors.email}</div>}
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', alignItems: 'end' }}>
                                            <div>
                                                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Prefer Contact via</label>
                                                <select value={socialType} onChange={e => setSocialType(e.target.value)}
                                                    style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', fontWeight: 600, borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box', cursor: 'pointer' }}>
                                                    <option value="WhatsApp">WhatsApp</option>
                                                    <option value="Telegram">Telegram</option>
                                                    <option value="Email">Email Only</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Username / Handle / Number</label>
                                                <input type="text" placeholder={getHandlePlaceholder()} value={handle}
                                                    onChange={e => setHandle(e.target.value)}
                                                    style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                            </div>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Message details *</label>
                                            <textarea rows="5" placeholder="Inquire about batch COAs, sample requests, or bulk order pricing..." value={message}
                                                onChange={e => { setMessage(e.target.value); setFieldErrors(prev => ({ ...prev, message: '' })); }}
                                                style={{ width: '100%', padding: '12px 14px', fontSize: '0.88rem', lineHeight: 1.5, borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                            {fieldErrors.message && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginTop: 4 }}>{fieldErrors.message}</div>}
                                        </div>
                                        <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 46, fontSize: '0.95rem', fontWeight: 700, borderRadius: 'var(--border-radius-sm)', marginTop: 4 }}>
                                            🚀 Submit Message Request
                                        </button>
                                    </form>
                                </>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                                    <div style={{ fontSize: '3rem', color: 'var(--accent-color)', marginBottom: 12 }}>✓</div>
                                    <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>Message Sent</h3>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: 24, lineHeight: 1.6 }}>
                                        Thank you, <strong style={{ color: 'var(--text-primary)' }}>{name}</strong>. A representative will contact you on <strong>{socialType}</strong> shortly.
                                    </p>
                                    <button type="button" className="btn btn-secondary" onClick={() => {
                                        setName(''); setEmail(''); setHandle(''); setMessage(''); setSubmitted(false);
                                    }}>Send Another Message</button>
                                </div>
                            )}
                        </div>

                        <div style={{ display: activeTab === 'partner' ? 'block' : 'none', padding: '32px', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', boxShadow: '0 12px 32px rgba(15, 23, 42, 0.04)' }}>
                            {pSubmitted ? (
                                <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                                    <div style={{ fontSize: '3rem', color: 'var(--accent-color)', marginBottom: 12 }}>?</div>
                                    <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>{t('contact.tabPartner')}</h3>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.6 }}>{t('contact.partnerSuccess')}</p>
                                    <button type="button" className="btn btn-secondary" style={{ marginTop: 18 }} onClick={() => { setPSubmitted(false); setPRequirement(''); }}>{t('contact.partnerSubmit')}</button>
                                </div>
                            ) : (
                                <form onSubmit={async (e) => {
                                    e.preventDefault();
                                    const contactType = pWhatsapp.trim() ? 'whatsapp' : (pTelegram.trim() ? 'telegram' : '');
                                    if (!pName.trim() || !pEmail.trim() || !contactType || !pRequirement.trim() || !partnerId) {
                                        setPError(t('contact.atLeastOneContact'));
                                        return;
                                    }
                                    setPSubmitting(true); setPError('');
                                    try {
                                        const res = await fetch('/api/contact/partner-request', {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ partnerId, name: pName.trim(), email: pEmail.trim(), contactType, contactValue: contactType === 'whatsapp' ? pWhatsapp.trim() : pTelegram.trim(), country: partnerCountry, requirement: pRequirement.trim(), website: pWebsite })
                                        });
                                        const data = await res.json();
                                        if (data.success) {
                                            try { localStorage.setItem('pepmake_pc_name', pName.trim()); localStorage.setItem('pepmake_pc_email', pEmail.trim()); localStorage.setItem('pepmake_pc_wa', pWhatsapp.trim()); } catch {}
                                            setPSubmitted(true);
                                        } else {
                                            setPError(data.error || t('contact.partnerError'));
                                        }
                                    } catch {
                                        setPError(t('contact.partnerError'));
                                    } finally {
                                        setPSubmitting(false);
                                    }
                                }} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                                    <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>{t('contact.partnerFormTitle')}</h3>
                                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.5 }}>{t('contact.partnerFormDesc')}</p>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{t('contact.partnerCountry')} *</label>
                                            <CountryFlagSelect
                                                countries={partnerCountries}
                                                codeByCountry={codeByCountry}
                                                value={partnerCountry}
                                                onChange={setPartnerCountry}
                                                placeholder={t('contact.partnerCountryPlaceholder')}
                                            />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{t('contact.partnerSelect')} *</label>
                                            <select value={partnerId} onChange={(e) => setPartnerId(e.target.value)} disabled={!partnerCountry} style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box', cursor: partnerCountry ? 'pointer' : 'not-allowed' }}>
                                                <option value="">{t('contact.partnerSelectPlaceholder')}</option>
                                                {partners.filter(p => p.country === partnerCountry).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    {partnerId && (() => {
                                        const p = partners.find(x => String(x.id) === String(partnerId));
                                        if (!p) return null;
                                        return (
                                            <div style={{ padding: '14px 16px', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.85rem', lineHeight: 1.6 }}>
                                                <strong style={{ color: 'var(--text-primary)' }}>{p.name}</strong>
                                                <span style={{ color: 'var(--text-muted)' }}> ? {p.region}</span>
                                                {(p.caps || []).length > 0 && (
                                                    <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                                        {p.caps.map((c, i) => <span key={i} className="cap-badge">{c}</span>)}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{t('contact.name')} *</label>
                                            <input type="text" value={pName} onChange={(e) => setPName(e.target.value)} style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{t('contact.email')} *</label>
                                            <input type="email" value={pEmail} onChange={(e) => setPEmail(e.target.value)} style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{t('contact.whatsapp')} *</label>
                                            <input type="tel" value={pWhatsapp} onChange={(e) => setPWhatsapp(e.target.value)} placeholder="+1 234 567 890" style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--accent-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{t('contact.telegram')}</label>
                                            <input type="text" value={pTelegram} onChange={(e) => setPTelegram(e.target.value)} placeholder="@username" style={{ width: '100%', height: 44, padding: '0 14px', fontSize: '0.9rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                        </div>
                                    </div>
                                    <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '-10px' }}>{t('contact.contactTypeHint')}</p>

                                    <div>
                                        <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{t('contact.requirement')} *</label>
                                        <textarea rows="5" value={pRequirement} onChange={(e) => setPRequirement(e.target.value)} placeholder={t('contact.requirementPlaceholder')} style={{ width: '100%', padding: '12px 14px', fontSize: '0.88rem', lineHeight: 1.5, borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', boxSizing: 'border-box' }} />
                                    </div>

                                    {/* Honeypot (hidden from humans) */}
                                    <div style={{ position: 'absolute', left: '-9999px', top: '-9999px' }} aria-hidden="true">
                                        <input type="text" value={pWebsite} onChange={(e) => setPWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
                                    </div>

                                    {pError && <div style={{ color: '#ef4444', fontSize: '0.82rem' }}>{pError}</div>}

                                    <button type="submit" disabled={pSubmitting} className="btn btn-primary" style={{ width: '100%', height: 46, fontSize: '0.95rem', fontWeight: 700, borderRadius: 'var(--border-radius-sm)', marginTop: 4 }}>
                                        {pSubmitting ? t('common.loading') : t('contact.partnerSubmit')}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
