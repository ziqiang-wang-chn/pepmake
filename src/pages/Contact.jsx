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
    const glyphColor = platform === 'email' ? 'var(--text-primary)' : color;
    return (
        <span className="contact-channel-icon" style={{ color: glyphColor }} aria-hidden="true">
            {platform === 'whatsapp'
                ? <WhatsAppIcon />
                : platform === 'telegram'
                    ? <TelegramIcon />
                    : <span className="contact-channel-icon-text">@</span>}
        </span>
    );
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
        if (!email.trim()) errors.email = t('contact.emailRequired');
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = t('contact.emailInvalid');
        if (!message.trim()) errors.message = t('contact.messageRequired');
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
            else { setSubmitError(data.error || t('contact.submitFailed')); }
        } catch (err) {
            console.error('Contact submission error:', err);
            setSubmitError('Network error. Please try again or contact us directly.');
        } finally { setIsSubmitting(false); }
    };

    const getHandlePlaceholder = () => {
        if (socialType === 'WhatsApp') return t('contact.phonePlaceholder');
        if (socialType === 'Telegram') return t('contact.telegramPlaceholder');
        return t('contact.emailHandlePlaceholder');
    };

    return (
        <>
            <Helmet>
                <title>{t('contact.title')}</title>
                <meta name="description" content={t('contact.desc')} />
            </Helmet>

            <section className="page-hero">
                <div className="section-container">
                    <span className="page-eyebrow"><span className="eyebrow-num">01</span>Support</span>
                    <h1 className="page-title">{t('contact.h1')}</h1>
                    <p className="page-subtitle">
                        {t('contact.heroDesc')}
                    </p>
                </div>
            </section>

            <section className="section-y contact-details-section">
                <div className="section-container">
                    <div className="contact-tabs">
                        <button type="button" className={activeTab === 'company' ? 'pill is-active' : 'pill'} aria-pressed={activeTab === 'company'} onClick={() => setActiveTab('company')}>
                            {t('contact.tabCompany')}
                        </button>
                        <button type="button" className={activeTab === 'partner' ? 'pill is-active' : 'pill'} aria-pressed={activeTab === 'partner'} onClick={() => setActiveTab('partner')}>
                            {t('contact.tabPartner')}
                        </button>
                    </div>

                    <div className="contact-layout-grid">

                        {/* Left Side: Contact Groups Accordion */}
                        <div className="contact-channels-info">
                            <h2 className="contact-sub-title">{t('contact.channelsTitle')}</h2>
                            <p className="contact-intro-text">
                                {t('contact.channelsDesc')}
                            </p>

                            <div className="channel-cards-list">
                                {CONTACT_GROUPS.map((group, gi) => {
                                    const hasMultiple = group.contacts.length > 1;
                                    const isOpen = expanded === gi;

                                    // Single contact → direct link, no accordion
                                    if (!hasMultiple) {
                                        const c = group.contacts[0];
                                        return (
                                            <a key={gi} href={c.url} target="_blank" rel="noopener noreferrer" className="contact-channel-card">
                                                <ChannelIcon platform={group.platform} color={group.color} />
                                                <div className="contact-channel-main">
                                                    <h3 className="contact-channel-name">{c.label}</h3>
                                                    <span className="contact-channel-value">{c.value}</span>
                                                    {c.subtitle && <p className="contact-channel-sub">{c.subtitle}</p>}
                                                </div>
                                                <span className="contact-channel-arrow" aria-hidden="true">↗</span>
                                            </a>
                                        );
                                    }

                                    // Multiple contacts → accordion
                                    return (
                                        <div key={gi}>
                                            <div
                                                className={isOpen ? 'contact-channel-card is-open' : 'contact-channel-card'}
                                                onClick={() => setExpanded(isOpen ? null : gi)}
                                                role="button"
                                                tabIndex={0}
                                                aria-expanded={isOpen}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        setExpanded(isOpen ? null : gi);
                                                    }
                                                }}>
                                                <ChannelIcon platform={group.platform} color={group.color} />
                                                <div className="contact-channel-main">
                                                    <h3 className="contact-channel-name">{group.label}</h3>
                                                    <span className="contact-channel-value">{group.contacts.length} contacts</span>
                                                </div>
                                                <span className="contact-channel-caret" aria-hidden="true">▼</span>
                                            </div>

                                            {isOpen && (
                                                <div className="contact-channel-list">
                                                    {group.contacts.map((c, ci) => (
                                                        <a key={ci} href={c.url} target="_blank" rel="noopener noreferrer" className="contact-channel-card is-sub">
                                                            <div className="contact-channel-main">
                                                                <h3 className="contact-channel-name">{c.label}</h3>
                                                                <span className="contact-channel-value">{c.value}</span>
                                                                {c.subtitle && <p className="contact-channel-sub">{c.subtitle}</p>}
                                                            </div>
                                                            <span className="contact-channel-arrow" aria-hidden="true">↗</span>
                                                        </a>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Right Side: Message Form */}
                        <div className="card is-static contact-form-panel" style={{ display: activeTab === 'company' ? 'block' : 'none' }}>
                            {!submitted ? (
                                <>
                                    <h3 className="contact-form-title">{t('contact.formTitle')}</h3>
                                    <p className="contact-form-desc">
                                        {t('contact.formDesc')}
                                    </p>

                                    <form onSubmit={handleSubmit} noValidate className="contact-form">
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="contact-name">{t('contact.nameLabel')}</label>
                                            <input id="contact-name" type="text" className="contact-input" placeholder={t('contact.namePlaceholder')} value={name}
                                                required aria-required="true"
                                                aria-invalid={Boolean(fieldErrors.name)}
                                                aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
                                                onChange={e => { setName(e.target.value); setFieldErrors(prev => ({ ...prev, name: '' })); }} />
                                            {fieldErrors.name && <div className="contact-field-error" id="contact-name-error" role="alert">{fieldErrors.name}</div>}
                                        </div>
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="contact-email">{t('contact.emailLabel')}</label>
                                            <input id="contact-email" type="email" className="contact-input" placeholder={t('contact.emailHandlePlaceholder')} value={email}
                                                required aria-required="true"
                                                aria-invalid={Boolean(fieldErrors.email)}
                                                aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                                                onChange={e => { setEmail(e.target.value); setFieldErrors(prev => ({ ...prev, email: '' })); }} />
                                            {fieldErrors.email && <div className="contact-field-error" id="contact-email-error" role="alert">{fieldErrors.email}</div>}
                                        </div>
                                        <div className="contact-field-row">
                                            <div className="contact-field">
                                                <label className="contact-label" htmlFor="contact-channel">{t('contact.viaLabel')}</label>
                                                <select id="contact-channel" className="contact-select" value={socialType} onChange={e => setSocialType(e.target.value)}>
                                                    <option value="WhatsApp">WhatsApp</option>
                                                    <option value="Telegram">Telegram</option>
                                                    <option value="Email">{t('contact.viaEmail')}</option>
                                                </select>
                                            </div>
                                            <div className="contact-field">
                                                <label className="contact-label" htmlFor="contact-handle">{t('contact.handleLabel')}</label>
                                                <input id="contact-handle" type="text" className="contact-input" placeholder={getHandlePlaceholder()} value={handle}
                                                    onChange={e => setHandle(e.target.value)} />
                                            </div>
                                        </div>
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="contact-message">{t('contact.messageLabel')}</label>
                                            <textarea id="contact-message" rows="5" className="contact-textarea" placeholder={t('contact.messagePlaceholder')} value={message}
                                                required aria-required="true"
                                                aria-invalid={Boolean(fieldErrors.message)}
                                                aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                                                onChange={e => { setMessage(e.target.value); setFieldErrors(prev => ({ ...prev, message: '' })); }} />
                                            {fieldErrors.message && <div className="contact-field-error" id="contact-message-error" role="alert">{fieldErrors.message}</div>}
                                        </div>
                                        {submitError && <div className="contact-form-error" role="alert">{submitError}</div>}
                                        <button type="submit" className="btn btn-primary contact-submit" disabled={isSubmitting}>
                                            {isSubmitting ? t('common.loading') : t('contact.submit')}
                                        </button>
                                    </form>
                                </>
                            ) : (
                                <div className="contact-success">
                                    <div className="contact-success-mark">✓</div>
                                    <h3 className="contact-success-title">{t('contact.successTitle')}</h3>
                                    <p className="contact-success-text">
                                        {t('contact.successText', { name, channel: socialType })}
                                    </p>
                                    <button type="button" className="btn btn-secondary" onClick={() => {
                                        setName(''); setEmail(''); setHandle(''); setMessage(''); setSubmitted(false);
                                    }}>{t('contact.sendAnother')}</button>
                                </div>
                            )}
                        </div>

                        <div className="card is-static contact-form-panel" style={{ display: activeTab === 'partner' ? 'block' : 'none' }}>
                            {pSubmitted ? (
                                <div className="contact-success">
                                    <div className="contact-success-mark">✓</div>
                                    <h3 className="contact-success-title">{t('contact.tabPartner')}</h3>
                                    <p className="contact-success-text">{t('contact.partnerSuccess')}</p>
                                    <button type="button" className="btn btn-secondary contact-success-action" onClick={() => { setPSubmitted(false); setPRequirement(''); }}>{t('contact.partnerSubmit')}</button>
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
                                }} noValidate className="contact-form">
                                    <h3 className="contact-form-title">{t('contact.partnerFormTitle')}</h3>
                                    <p className="contact-form-desc">{t('contact.partnerFormDesc')}</p>

                                    <div className="contact-field-row">
                                        <div className="contact-field">
                                            <label className="contact-label">{t('contact.partnerCountry')} *</label>
                                            <CountryFlagSelect
                                                countries={partnerCountries}
                                                codeByCountry={codeByCountry}
                                                value={partnerCountry}
                                                onChange={setPartnerCountry}
                                                placeholder={t('contact.partnerCountryPlaceholder')}
                                            />
                                        </div>
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="partner-select">{t('contact.partnerSelect')} *</label>
                                            <select id="partner-select" className="contact-select" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} disabled={!partnerCountry}>
                                                <option value="">{t('contact.partnerSelectPlaceholder')}</option>
                                                {partners.filter(p => p.country === partnerCountry).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    {partnerId && (() => {
                                        const p = partners.find(x => String(x.id) === String(partnerId));
                                        if (!p) return null;
                                        return (
                                            <div className="contact-partner-note">
                                                <strong>{p.name}</strong>
                                                <span className="contact-partner-region">{p.region}</span>
                                                {(p.caps || []).length > 0 && (
                                                    <div className="contact-partner-caps">
                                                        {p.caps.map((c, i) => <span key={i} className="badge">{c}</span>)}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    <div className="contact-field-row">
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="partner-name">{t('contact.name')} *</label>
                                            <input id="partner-name" type="text" className="contact-input" value={pName} onChange={(e) => setPName(e.target.value)} />
                                        </div>
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="partner-email">{t('contact.email')} *</label>
                                            <input id="partner-email" type="email" className="contact-input" value={pEmail} onChange={(e) => setPEmail(e.target.value)} />
                                        </div>
                                    </div>

                                    <div className="contact-field-row">
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="partner-whatsapp">{t('contact.whatsapp')} *</label>
                                            <input id="partner-whatsapp" type="tel" className="contact-input" value={pWhatsapp} onChange={(e) => setPWhatsapp(e.target.value)} placeholder="+1 234 567 890" />
                                        </div>
                                        <div className="contact-field">
                                            <label className="contact-label" htmlFor="partner-telegram">{t('contact.telegram')}</label>
                                            <input id="partner-telegram" type="text" className="contact-input" value={pTelegram} onChange={(e) => setPTelegram(e.target.value)} placeholder="@username" />
                                        </div>
                                    </div>
                                    <p className="contact-form-note">{t('contact.contactTypeHint')}</p>

                                    <div className="contact-field">
                                        <label className="contact-label" htmlFor="partner-requirement">{t('contact.requirement')} *</label>
                                        <textarea id="partner-requirement" rows="5" className="contact-textarea" value={pRequirement} onChange={(e) => setPRequirement(e.target.value)} placeholder={t('contact.requirementPlaceholder')} />
                                    </div>

                                    {/* Honeypot (hidden from humans) */}
                                    <div className="contact-honeypot" aria-hidden="true">
                                        <input type="text" value={pWebsite} onChange={(e) => setPWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
                                    </div>

                                    {pError && <div className="contact-form-error">{pError}</div>}

                                    <button type="submit" disabled={pSubmitting} className="btn btn-primary contact-submit">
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
