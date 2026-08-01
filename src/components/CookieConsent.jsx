import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import { Link } from 'react-router-dom';

/**
 * GDPR / CCPA Cookie Consent Banner
 * Appears at the bottom of the page on first visit.
 * Stores consent preference in localStorage with a 365-day expiry.
 */
export default function CookieConsent() {
    const { t } = useI18n();
    const [visible, setVisible] = useState(false);
    const [preferences, setPreferences] = useState({ necessary: true, analytics: false, marketing: false });
    const [showDetails, setShowDetails] = useState(false);

    useEffect(() => {
        // Check if consent was already given
        const consent = localStorage.getItem('pepmake_cookie_consent');
        if (!consent) {
            // Show banner after a short delay
            const timer = setTimeout(() => setVisible(true), 1800);
            return () => clearTimeout(timer);
        }

        // Check if consent is older than 365 days — if so, ask again
        try {
            const data = JSON.parse(consent);
            if (data.timestamp && Date.now() - data.timestamp > 365 * 24 * 60 * 60 * 1000) {
                localStorage.removeItem('pepmake_cookie_consent');
                const timer = setTimeout(() => setVisible(true), 1800);
                return () => clearTimeout(timer);
            }
        } catch {
            localStorage.removeItem('pepmake_cookie_consent');
            const timer = setTimeout(() => setVisible(true), 1800);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleAcceptAll = () => {
        saveConsent({ necessary: true, analytics: true, marketing: true });
        setVisible(false);
    };

    const handleAcceptNecessary = () => {
        saveConsent({ necessary: true, analytics: false, marketing: false });
        setVisible(false);
    };

    const handleSavePreferences = () => {
        saveConsent(preferences);
        setVisible(false);
    };

    const saveConsent = (prefs) => {
        localStorage.setItem('pepmake_cookie_consent', JSON.stringify({
            ...prefs,
            timestamp: Date.now(),
            version: 1,
        }));
    };

    if (!visible) return null;

    return (
        <>
            {/* Backdrop */}
            <div style={{
                position: 'fixed', inset: 0, zIndex: 9998,
                backgroundColor: showDetails ? 'rgba(0,0,0,0.45)' : 'transparent',
                pointerEvents: showDetails ? 'auto' : 'none',
                transition: 'background-color 0.3s',
            }} onClick={() => showDetails && setShowDetails(false)} />

            {/* Floating Bottom-Right Banner (Non-Obtrusive) */}
            <div style={{
                position: 'fixed',
                bottom: '24px',
                right: '24px',
                left: 'auto',
                transform: 'none',
                zIndex: 9999,
                width: 'min(90vw, 380px)',
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                borderRadius: '16px',
                boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
                padding: showDetails ? '20px' : '16px 20px',
                color: '#f8fafc',
                fontSize: '0.84rem',
                lineHeight: 1.5,
                transition: 'all 0.3s ease',
            }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <span style={{ fontSize: '1.4rem' }}>&#x1F6E1;&#xFE0F;</span>
                    <div>
                        <strong style={{ fontSize: '0.95rem' }}>Cookie Consent</strong>
                        <span style={{ color: 'var(--text-muted, #94a3b8)', fontSize: '0.78rem', marginLeft: '8px' }}>
                            GDPR / CCPA
                        </span>
                    </div>
                </div>

                <p style={{ color: 'var(--text-secondary, #cbd5e1)', margin: '0 0 14px 0', fontSize: '0.84rem' }}>
                    {t('cookie.text')}
                    all cookies. Read our{' '}
                    <Link to="/privacy" style={{ color: 'var(--accent-color, #0d9488)', fontWeight: 600, textDecoration: 'underline' }}>
                        Privacy Policy
                    </Link>{' '}
                    for details.
                </p>

                {/* Preferences Panel */}
                {showDetails && (
                    <div style={{
                        backgroundColor: 'var(--bg-tertiary, #1e293b)',
                        borderRadius: '8px',
                        padding: '16px',
                        marginBottom: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                    }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', opacity: 0.6 }}>
                            <input type="checkbox" checked disabled style={{ accentColor: '#0d9488', width: '16px', height: '16px' }} />
                            <div>
                                <strong style={{ fontSize: '0.82rem' }}>Strictly Necessary</strong>
                                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                                    Required for the website to function (session, cart, auth). Cannot be disabled.
                                </span>
                            </div>
                        </label>

                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                            <input
                                type="checkbox"
                                checked={preferences.analytics}
                                onChange={(e) => setPreferences(p => ({ ...p, analytics: e.target.checked }))}
                                style={{ accentColor: '#0d9488', width: '16px', height: '16px' }}
                            />
                            <div>
                                <strong style={{ fontSize: '0.82rem' }}>Analytics & Performance</strong>
                                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                                    Helps us understand how visitors interact with our site (Cloudflare Web Analytics).
                                </span>
                            </div>
                        </label>

                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                            <input
                                type="checkbox"
                                checked={preferences.marketing}
                                onChange={(e) => setPreferences(p => ({ ...p, marketing: e.target.checked }))}
                                style={{ accentColor: '#0d9488', width: '16px', height: '16px' }}
                            />
                            <div>
                                <strong style={{ fontSize: '0.82rem' }}>Referral & Marketing</strong>
                                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                                    Used to track referral codes and partner attribution links.
                                </span>
                            </div>
                        </label>
                    </div>
                )}

                {/* Action Buttons */}
                <div style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    justifyContent: showDetails ? 'space-between' : 'flex-end',
                }}>
                    <button
                        onClick={() => setShowDetails(!showDetails)}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-muted, #94a3b8)',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            textDecoration: 'underline',
                            padding: '10px 6px',
                            minHeight: '36px',
                        }}
                    >
                        {showDetails ? '← Hide details' : 'Customize preferences'}
                    </button>

                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            onClick={handleAcceptNecessary}
                            style={{
                                padding: '9px 18px',
                                minHeight: '40px',
                                background: 'var(--bg-tertiary, #1e293b)',
                                color: 'var(--text-secondary, #cbd5e1)',
                                border: '1px solid var(--border-color, #334155)',
                                borderRadius: '8px',
                                fontWeight: 600,
                                fontSize: '0.82rem',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                            }}
                        >
                            Necessary Only
                        </button>

                        {showDetails ? (
                            <button
                                onClick={handleSavePreferences}
                                style={{
                                    padding: '9px 18px',
                                minHeight: '40px',
                                    background: 'var(--accent-color, #0d9488)',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '8px',
                                    fontWeight: 700,
                                    fontSize: '0.82rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                }}
                            >
                                Save Preferences
                            </button>
                        ) : (
                            <button
                                onClick={handleAcceptAll}
                                style={{
                                    padding: '9px 18px',
                                minHeight: '40px',
                                    background: 'var(--accent-color, #0d9488)',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '8px',
                                    fontWeight: 700,
                                    fontSize: '0.82rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                }}
                            >
                                {t('cookie.accept')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
